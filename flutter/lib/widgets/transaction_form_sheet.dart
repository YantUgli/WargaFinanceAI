import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../models/transaction.dart';
import '../providers/transaction_provider.dart';
import '../services/feedback_service.dart';

// Form tambah/edit transaksi berupa modal bottom sheet.
// - Jika [existing] = null  -> mode TAMBAH (Create)
// - Jika [existing] terisi   -> mode EDIT  (Update)
class TransactionFormSheet extends StatefulWidget {
  final TransactionModel? existing;
  const TransactionFormSheet({super.key, this.existing});

  @override
  State<TransactionFormSheet> createState() => _TransactionFormSheetState();
}

class _TransactionFormSheetState extends State<TransactionFormSheet> {
  final _formKey = GlobalKey<FormState>();

  late String _type;
  late String _category;
  late final TextEditingController _amountCtrl;
  late final TextEditingController _noteCtrl;
  late DateTime _date;

  bool get _isEdit => widget.existing != null;

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _type = e?.type ?? TransactionModel.typeIncome;
    _category = e?.category ?? Categories.income.first;
    _amountCtrl =
        TextEditingController(text: e != null ? e.amount.toStringAsFixed(0) : '');
    _noteCtrl = TextEditingController(text: e?.note ?? '');
    _date = e != null ? (DateTime.tryParse(e.date) ?? DateTime.now()) : DateTime.now();
  }

  @override
  void dispose() {
    _amountCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  // Pilihan kategori menyesuaikan tipe yang sedang dipilih.
  List<String> get _categoryOptions =>
      _type == TransactionModel.typeIncome ? Categories.income : Categories.expense;

  void _onTypeChanged(String type) {
    setState(() {
      _type = type;
      // Jika kategori lama tidak valid untuk tipe baru, reset ke opsi pertama.
      if (!_categoryOptions.contains(_category)) {
        _category = _categoryOptions.first;
      }
    });
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2020),
      lastDate: DateTime(2100),
    );
    if (picked != null) setState(() => _date = picked);
  }

  String _dateToIso(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final trx = TransactionModel(
      id: widget.existing?.id,
      type: _type,
      // Bersihkan titik pemisah ribuan sebelum di-parse.
      amount: double.parse(_amountCtrl.text.replaceAll('.', '').replaceAll(',', '')),
      category: _category,
      note: _noteCtrl.text.trim(),
      date: _dateToIso(_date),
    );

    final prov = context.read<TransactionProvider>();
    if (_isEdit) {
      await prov.updateTransaction(trx);
    } else {
      await prov.addTransaction(trx);
    }
    // Umpan balik multimedia: suara "sukses" + toast konfirmasi.
    await FeedbackService.instance.transactionSaved(trx);
    if (!mounted) return;
    Navigator.pop(context, true); // kirim sinyal sukses ke pemanggil
  }

  @override
  Widget build(BuildContext context) {
    const emerald = Color(0xFF059669);
    // Padding bawah mengikuti tinggi keyboard agar field tidak tertutup.
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Padding(
      padding: EdgeInsets.fromLTRB(20, 16, 20, bottomInset + 20),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(
                  color: Colors.grey[300],
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            Text(
              _isEdit ? 'Edit Transaksi' : 'Tambah Transaksi',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),

            // Pemilih tipe: Pemasukan / Pengeluaran
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(
                  value: TransactionModel.typeIncome,
                  label: Text('Pemasukan'),
                  icon: Icon(Icons.arrow_downward),
                ),
                ButtonSegment(
                  value: TransactionModel.typeExpense,
                  label: Text('Pengeluaran'),
                  icon: Icon(Icons.arrow_upward),
                ),
              ],
              selected: {_type},
              onSelectionChanged: (s) => _onTypeChanged(s.first),
            ),
            const SizedBox(height: 16),

            // Nominal
            TextFormField(
              controller: _amountCtrl,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              decoration: const InputDecoration(
                labelText: 'Nominal (Rp)',
                prefixText: 'Rp ',
                border: OutlineInputBorder(),
              ),
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'Nominal wajib diisi';
                final n = double.tryParse(v.replaceAll('.', ''));
                if (n == null || n <= 0) return 'Nominal tidak valid';
                return null;
              },
            ),
            const SizedBox(height: 16),

            // Kategori (menyesuaikan tipe)
            DropdownButtonFormField<String>(
              initialValue: _category,
              decoration: const InputDecoration(
                labelText: 'Kategori',
                border: OutlineInputBorder(),
              ),
              items: _categoryOptions
                  .map((c) => DropdownMenuItem(
                        value: c,
                        child: Row(
                          children: [
                            Icon(Categories.icon(c), size: 18),
                            const SizedBox(width: 8),
                            Text(Categories.label(c)),
                          ],
                        ),
                      ))
                  .toList(),
              onChanged: (v) => setState(() => _category = v!),
            ),
            const SizedBox(height: 16),

            // Catatan / deskripsi
            TextFormField(
              controller: _noteCtrl,
              decoration: const InputDecoration(
                labelText: 'Catatan',
                hintText: 'mis. Penjualan 12 porsi nasi goreng',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),

            // Tanggal
            InkWell(
              onTap: _pickDate,
              child: InputDecorator(
                decoration: const InputDecoration(
                  labelText: 'Tanggal',
                  border: OutlineInputBorder(),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.calendar_today, size: 18),
                    const SizedBox(width: 8),
                    Text(_dateToIso(_date)),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),

            // Tombol simpan
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: emerald,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: _save,
                icon: const Icon(Icons.save),
                label: Text(_isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
