import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../models/chat_parse_result.dart';
import '../models/transaction.dart';
import '../providers/settings_provider.dart';
import '../providers/transaction_provider.dart';
import '../services/ai_service.dart';
import '../services/feedback_service.dart';
import '../services/local_parser.dart';
import '../theme/warga_theme.dart';
import '../utils/formatter.dart';
import '../widgets/amount.dart';
import '../widgets/field_header.dart';

// Pesan chat (model lokal layar ini).
class _ChatMessage {
  final String text;
  final bool fromUser; // true = pengguna, false = asisten AI
  final TransactionModel? trx; // kartu transaksi (bila ada yang tersimpan)
  final bool offline; // ditandai bila hasil dari parser lokal
  _ChatMessage(this.text, this.fromUser, {this.trx, this.offline = false});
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

    // Simpan transaksi bila nominal terdeteksi.
    TransactionModel? savedTrx;
    if (result.nominal > 0) {
      savedTrx = result.toTransaction();
      await txProv.addTransaction(savedTrx);
      // Umpan balik multimedia: suara "sukses" + toast.
      await FeedbackService.instance.transactionSaved(savedTrx);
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
            _clean(result.reply),
            false,
            trx: savedTrx,
            offline: offline,
          ),
        );
      }
      _isSending = false;
    });
    _scrollToBottom();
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
            _receipt(msg.trx!),
          ],
          // Penanda mode offline.
          if (msg.offline) ...[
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

  // Lembar struk: apa yang baru tercatat.
  Widget _receipt(TransactionModel trx) {
    final income = trx.isIncome;
    final color = income ? Warna.income : Warna.expense;
    return PaperSheet(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Tercatat di buku kas',
            style: WargaType.label.copyWith(color: Warna.inkMuted),
          ),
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
        ],
      ),
    );
  }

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
