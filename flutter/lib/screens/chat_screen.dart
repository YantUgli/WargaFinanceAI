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
import '../utils/app_colors.dart';
import '../utils/formatter.dart';

// Pesan chat (model lokal layar ini).
class _ChatMessage {
  final String text;
  final bool fromUser; // true = pengguna, false = asisten AI
  final TransactionModel? trx; // kartu transaksi (bila ada yang tersimpan)
  final bool offline; // ditandai bila hasil dari parser lokal
  _ChatMessage(this.text, this.fromUser, {this.trx, this.offline = false});
}

// Layar Chat AI — ketik transaksi pakai bahasa sehari-hari, lalu otomatis
// dipilah & disimpan ke SQLite. Memakai backend Next.js (/api/chat) dengan
// parser lokal sebagai cadangan saat offline.
class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _inputCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  final AiService _ai = AiService();

  bool _isSending = false;

  final List<_ChatMessage> _messages = [
    _ChatMessage(
      'Halo Juragan! 👋 Ceritakan transaksi hari ini, '
      'misalnya "laku 12 porsi nasi goreng 240rb" atau "beli gas 22rb" — '
      'nanti saya catat otomatis.',
      false,
    ),
  ];

  @override
  void dispose() {
    _inputCtrl.dispose();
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
        _messages.add(_ChatMessage(
          'Hmm, saya belum menemukan nominal di pesan itu 🤔 '
          'Coba sertakan angka, mis. "laku 12 porsi 240rb" atau "beli gas 22rb".',
          false,
          offline: offline,
        ));
      } else {
        _messages.add(_ChatMessage(
          _clean(result.reply),
          false,
          trx: savedTrx,
          offline: offline,
        ));
      }
      _isSending = false;
    });
    _scrollToBottom();
  }

  // Hilangkan penanda markdown sederhana (*) dari balasan AI.
  String _clean(String s) => s.replaceAll('*', '').trim();

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeOut,
        );
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chat AI'),
        backgroundColor: AppColors.emerald,
        foregroundColor: Colors.white,
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              controller: _scrollCtrl,
              padding: const EdgeInsets.all(16),
              // +1 baris untuk indikator "mengetik" saat menunggu balasan.
              itemCount: _messages.length + (_isSending ? 1 : 0),
              itemBuilder: (context, i) {
                if (i >= _messages.length) return _typingBubble();
                return _bubble(_messages[i]);
              },
            ),
          ),
          _inputBar(),
        ],
      ),
    );
  }

  // Gelembung pesan (kanan = pengguna, kiri = AI).
  Widget _bubble(_ChatMessage msg) {
    final isUser = msg.fromUser;
    return Align(
      alignment: isUser ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(
          maxWidth: MediaQuery.of(context).size.width * 0.78,
        ),
        decoration: BoxDecoration(
          color: isUser ? AppColors.emerald : AppColors.card(context),
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(isUser ? 16 : 4),
            bottomRight: Radius.circular(isUser ? 4 : 16),
          ),
          border:
              isUser ? null : Border.all(color: AppColors.cardBorder(context)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              msg.text,
              style: TextStyle(
                  color: isUser ? Colors.white : AppColors.primaryText(context)),
            ),
            // Kartu transaksi yang baru tersimpan.
            if (msg.trx != null) ...[
              const SizedBox(height: 8),
              _trxCard(msg.trx!),
            ],
            // Penanda mode offline.
            if (msg.offline) ...[
              const SizedBox(height: 6),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.cloud_off,
                      size: 14, color: AppColors.subtleText(context)),
                  const SizedBox(width: 4),
                  Text('Dicatat offline',
                      style: TextStyle(
                          fontSize: 11, color: AppColors.subtleText(context))),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  // Kartu ringkas transaksi yang tersimpan dari chat.
  Widget _trxCard(TransactionModel trx) {
    final income = trx.isIncome;
    final color = income ? AppColors.emerald : AppColors.red;
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: color.withValues(alpha: 0.15),
            child: Icon(Categories.icon(trx.category), color: color, size: 18),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  trx.note.isEmpty ? Categories.label(trx.category) : trx.note,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                Text(
                  '${Categories.label(trx.category)} • ${Formatter.tanggal(trx.date)}',
                  style: TextStyle(
                      fontSize: 11, color: AppColors.subtleText(context)),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          Text(
            '${income ? '+' : '-'} ${Formatter.rupiah(trx.amount)}',
            style: TextStyle(color: color, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }

  // Indikator "asisten sedang mengetik".
  Widget _typingBubble() {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: AppColors.card(context),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.cardBorder(context)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(
              width: 16,
              height: 16,
              child: CircularProgressIndicator(strokeWidth: 2),
            ),
            const SizedBox(width: 10),
            Text('Menganalisis…',
                style: TextStyle(color: AppColors.subtleText(context))),
          ],
        ),
      ),
    );
  }

  // Bilah input + tombol kirim.
  Widget _inputBar() {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
        child: Row(
          children: [
            Expanded(
              child: TextField(
                controller: _inputCtrl,
                textInputAction: TextInputAction.send,
                onSubmitted: (_) => _send(),
                decoration: InputDecoration(
                  hintText: 'Tulis transaksi…',
                  filled: true,
                  fillColor: AppColors.card(context),
                  contentPadding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide(color: AppColors.cardBorder(context)),
                  ),
                  enabledBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(24),
                    borderSide: BorderSide(color: AppColors.cardBorder(context)),
                  ),
                ),
              ),
            ),
            const SizedBox(width: 8),
            FloatingActionButton(
              mini: true,
              backgroundColor: AppColors.emerald,
              foregroundColor: Colors.white,
              elevation: 0,
              onPressed: _isSending ? null : _send,
              child: const Icon(Icons.send),
            ),
          ],
        ),
      ),
    );
  }
}
