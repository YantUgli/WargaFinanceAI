import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../models/chat_parse_result.dart';
import '../models/transaction.dart';
import '../providers/settings_provider.dart';
import '../providers/transaction_provider.dart';
import '../services/ai_service.dart';
import '../services/confidence.dart';
import '../services/feedback_service.dart';
import '../services/local_parser.dart';
import '../theme/warga_theme.dart';
import '../utils/formatter.dart';
import '../widgets/amount.dart';
import '../widgets/field_header.dart';
import '../widgets/transaction_form_sheet.dart';

// Keadaan kartu transaksi di dalam chat.
enum _TrxState {
  saved, // sudah di buku kas (bisa Ubah / Batalkan)
  draft, // belum disimpan, menunggu "Simpan"
  cancelled, // dibatalkan setelah tersimpan
  discarded, // draf dibuang
}

// Pesan chat (model lokal layar ini).
class _ChatMessage {
  final String text;
  final bool fromUser; // true = pengguna, false = asisten AI
  TransactionModel? trx; // kartu transaksi (bila ada)
  final bool offline; // ditandai bila hasil dari parser lokal
  _TrxState state;
  DraftReason? reason; // alasan perlu dicek (hanya saat draf)
  _ChatMessage(
    this.text,
    this.fromUser, {
    this.trx,
    this.offline = false,
    this.state = _TrxState.saved,
    this.reason,
  });
}

// Contoh cepat: chip hanya mengisi kolom ketik, tidak pernah langsung mencatat.
const _suggestions = [
  ('Penjualan', 'laku 12 porsi nasi goreng 240rb'),
  ('Belanja stok', 'kulakan beras dan bumbu 180rb'),
  ('Operasional', 'beli gas melon 22rb'),
];

// Layar Catat (Chat AI) — ketik transaksi pakai bahasa sehari-hari, lalu
// otomatis dipilah & disimpan ke SQLite. Memakai backend Next.js (/api/chat)
// dengan parser lokal sebagai cadangan saat offline.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _inputCtrl = TextEditingController();
  final _inputFocus = FocusNode();
  final _scrollCtrl = ScrollController();
  final AiService _ai = AiService();

  bool _isSending = false;

  final List<_ChatMessage> _messages = [
    _ChatMessage(
      'Halo Juragan! Ceritakan transaksi hari ini, '
      'misalnya "laku 12 porsi nasi goreng 240rb" atau "beli gas 22rb". '
      'Nanti saya catat otomatis.',
      false,
    ),
  ];

  @override
  void initState() {
    super.initState();
    // Tombol kirim aktif/nonaktif mengikuti isi kolom ketik.
    _inputCtrl.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _inputCtrl.dispose();
    _inputFocus.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final text = _inputCtrl.text.trim();
    if (text.isEmpty || _isSending) return;

    // Ambil dependency sebelum await (hindari pakai context lintas async).
    final settings = context.read<SettingsProvider>();
    final txProv = context.read<TransactionProvider>();

    setState(() {
      _messages.add(_ChatMessage(text, true));
      _inputCtrl.clear();
      _isSending = true;
    });
    _scrollToBottom();

    ChatParseResult result;
    bool offline = false;
    try {
      // Coba lewat backend AI.
      result = await _ai.parse(baseUrl: settings.baseUrl, message: text);
    } catch (_) {
      // Gagal menghubungi server -> pakai parser lokal (mode offline).
      result = LocalParser.parse(text);
      offline = true;
    }

    // Simpan transaksi bila nominal terdeteksi. Hasil yang kurang yakin
    // (parser cadangan / nominal mencolok) jadi draf: belum masuk SQLite.
    TransactionModel? trx;
    DraftReason? reason;
    if (result.nominal > 0) {
      trx = result.toTransaction();
      reason = draftReason(
        fromFallback: offline || result.fromFallback,
        amount: trx.amount,
        type: trx.type,
        existing: txProv.transactions,
      );
      if (reason == null) {
        final id = await txProv.addTransaction(trx);
        trx = trx.copyWith(id: id);
        // Umpan balik multimedia: suara "sukses" + toast.
        await FeedbackService.instance.transactionSaved(trx);
      }
    }

    if (!mounted) return;
    setState(() {
      if (result.nominal <= 0) {
        _messages.add(
          _ChatMessage(
            'Hmm, saya belum menemukan nominal di pesan itu. '
            'Coba sertakan angka, mis. "laku 12 porsi 240rb" atau "beli gas 22rb".',
            false,
            offline: offline,
          ),
        );
      } else {
        _messages.add(
          _ChatMessage(
            reason == null
                ? _clean(result.reply)
                : 'Saya sudah baca catatan Anda, tapi belum disimpan. Cek dulu ya.',
            false,
            trx: trx,
            offline: offline,
            state: reason == null ? _TrxState.saved : _TrxState.draft,
            reason: reason,
          ),
        );
      }
      _isSending = false;
    });
    _scrollToBottom();
  }

  // Cari catatan di buku kas (SQLite) menurut id; null bila sudah dihapus.
  TransactionModel? _live(TransactionModel? trx) {
    if (trx?.id == null) return null;
    final list = context.read<TransactionProvider>().transactions;
    for (final t in list) {
      if (t.id == trx!.id) return t;
    }
    return null;
  }

  TransactionModel _withoutId(TransactionModel t) => TransactionModel(
    type: t.type,
    amount: t.amount,
    category: t.category,
    note: t.note,
    date: t.date,
  );

  // Masukkan draf ke buku kas (dengan isi terbaru bila sudah diubah).
  Future<void> _commitDraft(_ChatMessage msg, TransactionModel draft) async {
    final id = await context.read<TransactionProvider>().addTransaction(
      _withoutId(draft),
    );
    if (!mounted) return;
    setState(() {
      msg.trx = draft.copyWith(id: id);
      msg.state = _TrxState.saved;
      msg.reason = null;
    });
  }

  Future<void> _saveDraft(_ChatMessage msg) async {
    final draft = msg.trx!;
    await _commitDraft(msg, draft);
    if (mounted) await FeedbackService.instance.transactionSaved(msg.trx!);
  }

  // Ubah draf: form menyerahkan hasilnya ke sini, lalu langsung disimpan.
  Future<void> _editDraft(_ChatMessage msg) async {
    await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => TransactionFormSheet(
        existing: msg.trx,
        onSubmit: (edited) => _commitDraft(msg, edited),
      ),
    );
  }

  void _discardDraft(_ChatMessage msg) =>
      setState(() => msg.state = _TrxState.discarded);

  void _restoreDraft(_ChatMessage msg) =>
      setState(() => msg.state = _TrxState.draft);

  // Ubah catatan yang sudah tersimpan.
  Future<void> _editSaved(_ChatMessage msg) async {
    final live = _live(msg.trx);
    if (live == null) return;
    final changed = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => TransactionFormSheet(existing: live),
    );
    if (changed == true && mounted) {
      final fresh = _live(msg.trx);
      if (fresh != null) setState(() => msg.trx = fresh);
    }
  }

  // Batalkan catatan yang sudah tersimpan (hapus dari buku kas).
  Future<void> _cancelSaved(_ChatMessage msg) async {
    final live = _live(msg.trx);
    if (live == null) return;
    await context.read<TransactionProvider>().deleteTransaction(live.id!);
    if (!mounted) return;
    setState(() {
      msg.trx = live;
      msg.state = _TrxState.cancelled;
    });
  }

  // Urungkan pembatalan: catat lagi (id baru dari SQLite).
  Future<void> _undoCancel(_ChatMessage msg) async {
    final trx = msg.trx;
    if (trx == null) return;
    final id = await context.read<TransactionProvider>().addTransaction(
      _withoutId(trx),
    );
    if (!mounted) return;
    setState(() {
      msg.trx = trx.copyWith(id: id);
      msg.state = _TrxState.saved;
    });
  }

  // Chip contoh: isi kolom ketik lalu pilih nominalnya agar mudah diganti.
  void _prefill(String text) {
    _inputCtrl.text = text;
    final match = RegExp(
      r'\d+\s*(rb|ribu|k)?$',
      caseSensitive: false,
    ).firstMatch(text);
    _inputCtrl.selection = match == null
        ? TextSelection.collapsed(offset: text.length)
        : TextSelection(baseOffset: match.start, extentOffset: text.length);
    _inputFocus.requestFocus();
  }

  // Hilangkan penanda markdown sederhana (*) dari balasan AI.
  String _clean(String s) => s.replaceAll('*', '').trim();

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        final reduceMotion = MediaQuery.of(context).disableAnimations;
        final end = _scrollCtrl.position.maxScrollExtent;
        if (reduceMotion) {
          _scrollCtrl.jumpTo(end);
        } else {
          _scrollCtrl.animateTo(
            end,
            duration: const Duration(milliseconds: 250),
            curve: WargaTheme.easeOutQuint,
          );
        }
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    // Pantau buku kas supaya kartu mengikuti perubahan (ubah/hapus).
    context.watch<TransactionProvider>();
    return Scaffold(
      body: Column(
        children: [
          const FieldHeader(
            title: 'Catat',
            subtitle: 'Ketik uang masuk atau keluar, seperti cerita ke teman.',
          ),
          Expanded(
            child: ListView.builder(
              controller: _scrollCtrl,
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 16),
              // +1 baris untuk indikator "mengetik" saat menunggu balasan.
              itemCount: _messages.length + (_isSending ? 1 : 0),
              itemBuilder: (context, i) {
                if (i >= _messages.length) return _typing();
                final msg = _messages[i];
                return msg.fromUser ? _userBubble(msg) : _assistant(msg);
              },
            ),
          ),
          _composer(),
        ],
      ),
    );
  }

  // Pesan pengguna: gelembung biru tua di kanan.
  Widget _userBubble(_ChatMessage msg) {
    return Align(
      alignment: Alignment.centerRight,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.8,
        ),
        decoration: BoxDecoration(
          color: context.warna.fieldDeep,
          borderRadius: const BorderRadius.only(
            topLeft: Radius.circular(16),
            topRight: Radius.circular(16),
            bottomLeft: Radius.circular(16),
            bottomRight: Radius.circular(4),
          ),
        ),
        child: Text(
          msg.text,
          style: WargaType.body.copyWith(color: Warna.onField),
        ),
      ),
    );
  }

  // Balasan asisten: teks langsung di atas kertas, lalu lembar struk bila ada.
  Widget _assistant(_ChatMessage msg) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(msg.text, style: WargaType.body),
          if (msg.trx != null) ...[
            const SizedBox(height: 10),
            _receipt(msg),
          ],
          // Penanda mode offline.
          if (msg.offline && msg.state == _TrxState.saved) ...[
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.cloud_off, size: 16, color: Warna.inkMuted),
                const SizedBox(width: 6),
                Text('Dicatat offline, tanpa AI', style: WargaType.meta),
              ],
            ),
          ],
        ],
      ),
    );
  }

  // Lembar struk: apa yang baru tercatat (atau draf yang menunggu Simpan).
  Widget _receipt(_ChatMessage msg) {
    final snapshot = msg.trx!;

    // Draf dibuang / catatan dibatalkan: tampil dicoret dengan tombol Urungkan.
    if (msg.state == _TrxState.discarded || msg.state == _TrxState.cancelled) {
      final discarded = msg.state == _TrxState.discarded;
      return PaperSheet(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    discarded
                        ? 'Tidak disimpan, tidak masuk buku kas'
                        : 'Dibatalkan, tidak masuk buku kas',
                    style: WargaType.label.copyWith(color: Warna.expense),
                  ),
                ),
                TextButton(
                  onPressed: () =>
                      discarded ? _restoreDraft(msg) : _undoCancel(msg),
                  child: const Text('Urungkan'),
                ),
              ],
            ),
            Text(
              '${snapshot.note} · ${Formatter.rupiah(snapshot.amount)}',
              style: WargaType.body.copyWith(
                color: Warna.inkMuted,
                decoration: TextDecoration.lineThrough,
              ),
            ),
          ],
        ),
      );
    }

    final isDraft = msg.state == _TrxState.draft;
    final trx = isDraft ? snapshot : _live(snapshot);

    // Catatan sudah dihapus dari tempat lain (mis. layar Riwayat).
    if (trx == null) {
      return PaperSheet(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '${snapshot.note} · ${Formatter.rupiah(snapshot.amount)}',
              style: WargaType.body.copyWith(
                color: Warna.inkMuted,
                decoration: TextDecoration.lineThrough,
              ),
            ),
            const SizedBox(height: 2),
            Text('Sudah dihapus dari buku kas.', style: WargaType.meta),
          ],
        ),
      );
    }

    final income = trx.isIncome;
    final color = income ? Warna.income : Warna.expense;
    return PaperSheet(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            isDraft ? 'Belum disimpan, cek dulu' : 'Tercatat di buku kas',
            style: WargaType.label.copyWith(
              color: isDraft ? Warna.ink : Warna.inkMuted,
            ),
          ),
          if (isDraft && msg.reason != null) ...[
            const SizedBox(height: 2),
            Text(_reasonCopy(msg.reason!), style: WargaType.meta),
          ],
          const SizedBox(height: 8),
          Row(
            crossAxisAlignment: CrossAxisAlignment.baseline,
            textBaseline: TextBaseline.alphabetic,
            children: [
              Expanded(
                child: Text(
                  '${Categories.label(trx.category)} · ${income ? 'uang masuk' : 'uang keluar'}',
                  style: WargaType.label.copyWith(color: color),
                ),
              ),
              Amount(
                income ? trx.amount : -trx.amount,
                signed: true,
                color: color,
              ),
            ],
          ),
          if (trx.note.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(trx.note, style: WargaType.body),
          ],
          const SizedBox(height: 2),
          Text(Formatter.tanggal(trx.date), style: WargaType.meta),
          const Divider(height: 16),
          Align(
            alignment: Alignment.centerRight,
            child: Wrap(
              spacing: 4,
              children: [
                if (isDraft)
                  FilledButton(
                    onPressed: () => _saveDraft(msg),
                    child: const Text('Simpan'),
                  ),
                TextButton(
                  onPressed: () =>
                      isDraft ? _editDraft(msg) : _editSaved(msg),
                  child: const Text('Ubah'),
                ),
                TextButton(
                  style: TextButton.styleFrom(foregroundColor: Warna.expense),
                  onPressed: () =>
                      isDraft ? _discardDraft(msg) : _cancelSaved(msg),
                  child: Text(isDraft ? 'Buang' : 'Batalkan'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _reasonCopy(DraftReason r) => switch (r) {
    DraftReason.offline =>
      'Hasil ini dibaca tanpa bantuan asisten, jadi bisa kurang tepat.',
    DraftReason.outlier =>
      'Jumlahnya jauh lebih besar dari biasanya. Pastikan tidak salah ketik.',
  };

  // Indikator "asisten sedang menganalisis".
  Widget _typing() {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          const SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
          const SizedBox(width: 10),
          Text('Menganalisis…', style: WargaType.meta),
        ],
      ),
    );
  }

  // Chip contoh + kolom ketik berbentuk pil + tombol kirim.
  Widget _composer() {
    final canSend = _inputCtrl.text.trim().isNotEmpty && !_isSending;
    final field = Theme.of(context).colorScheme.primary;
    return Material(
      color: Warna.paper,
      child: DecoratedBox(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: Warna.line)),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(0, 10, 0, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SizedBox(
                height: 40,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: _suggestions.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 8),
                  itemBuilder: (_, i) {
                    final (label, text) = _suggestions[i];
                    return ActionChip(
                      label: Text(label),
                      labelStyle: WargaType.label,
                      backgroundColor: Warna.sheet,
                      side: const BorderSide(color: Warna.lineStrong),
                      shape: const StadiumBorder(),
                      tooltip: 'Isi contoh: $text',
                      onPressed: () => _prefill(text),
                    );
                  },
                ),
              ),
              const SizedBox(height: 10),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _inputCtrl,
                        focusNode: _inputFocus,
                        textInputAction: TextInputAction.send,
                        onSubmitted: (_) => _send(),
                        style: WargaType.body,
                        decoration: InputDecoration(
                          hintText: 'Tulis transaksi…',
                          contentPadding: const EdgeInsets.symmetric(
                            horizontal: 20,
                            vertical: 14,
                          ),
                          border: _pill(Warna.lineStrong, 1.5),
                          enabledBorder: _pill(Warna.lineStrong, 1.5),
                          focusedBorder: _pill(field, 2),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      onPressed: canSend ? _send : null,
                      tooltip: 'Kirim',
                      style: IconButton.styleFrom(
                        minimumSize: const Size(48, 48),
                        backgroundColor: field,
                        foregroundColor: Warna.onField,
                        disabledBackgroundColor: Warna.paperSunk,
                        disabledForegroundColor: Warna.inkMuted,
                      ),
                      icon: const Icon(Icons.send),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  OutlineInputBorder _pill(Color c, double w) => OutlineInputBorder(
    borderRadius: BorderRadius.circular(999),
    borderSide: BorderSide(color: c, width: w),
  );
}
