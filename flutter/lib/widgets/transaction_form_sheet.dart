import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../models/transaction.dart';
import '../providers/transaction_provider.dart';
import '../services/feedback_service.dart';
import '../theme/warga_theme.dart';
import '../utils/formatter.dart';

// Form tambah/edit transaksi berupa modal bottom sheet.
// - Jika [existing] = null  -> mode TAMBAH (Create)
// - Jika [existing] terisi   -> mode EDIT  (Update)
class TransactionFormSheet extends StatefulWidget {
  final TransactionModel? existing;

  // Bila diisi, form tidak menyimpan sendiri ke provider; hasil ketikan
  // diserahkan ke pemanggil (dipakai untuk mengubah draf dari chat).
  final Future<void> Function(TransactionModel trx)? onSubmit;
  const TransactionFormSheet({super.key, this.existing, this.onSubmit});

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
    _amountCtrl = TextEditingController(
      text: e != null ? e.amount.toStringAsFixed(0) : '',
    );
    _noteCtrl = TextEditingController(text: e?.note ?? '');
    _date = e != null
        ? (DateTime.tryParse(e.date) ?? DateTime.now())
        : DateTime.now();
  }

  @override
  void dispose() {
    _amountCtrl.dispose();
    _noteCtrl.dispose();
    super.dispose();
  }

  // Pilihan kategori menyesuaikan tipe yang sedang dipilih.
  List<String> get _categoryOptions => _type == TransactionModel.typeIncome
      ? Categories.income
      : Categories.expense;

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
      amount: double.parse(
        _amountCtrl.text.replaceAll('.', '').replaceAll(',', ''),
      ),
      category: _category,
      note: _noteCtrl.text.trim(),
      date: _dateToIso(_date),
    );

    final prov = context.read<TransactionProvider>();
    if (widget.onSubmit != null) {
      await widget.onSubmit!(trx);
    } else if (_isEdit) {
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
    // Padding bawah mengikuti tinggi keyboard agar field tidak tertutup.
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    final income = _type == TransactionModel.typeIncome;
    final moneyColor = income ? Warna.income : Warna.expense;
    final moneyTint = income ? Warna.incomeTint : Warna.expenseTint;

    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(20, 0, 20, bottomInset + 20),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              _isEdit ? 'Edit Transaksi' : 'Tambah Transaksi',
              style: WargaType.title,
            ),
            const SizedBox(height: 16),

            // Pemilih tipe: uang masuk / uang keluar (tanda, kata, dan warna bersama)
            SegmentedButton<String>(
              style: SegmentedButton.styleFrom(
                selectedBackgroundColor: moneyTint,
                selectedForegroundColor: moneyColor,
              ),
              segments: const [
                ButtonSegment(
                  value: TransactionModel.typeIncome,
                  label: Text('Uang masuk'),
                  icon: Icon(Icons.add),
                ),
                ButtonSegment(
                  value: TransactionModel.typeExpense,
                  label: Text('Uang keluar'),
                  icon: Icon(Icons.remove),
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
              style: WargaType.amountNote,
              decoration: const InputDecoration(
                labelText: 'Nominal',
                prefixText: 'Rp ',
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
              key: ValueKey(_type),
              initialValue: _category,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'Kategori'),
              style: WargaType.body,
              dropdownColor: Warna.sheet,
              borderRadius: BorderRadius.circular(WargaTheme.radiusControl),
              items: _categoryOptions
                  .map(
                    (c) => DropdownMenuItem(
                      value: c,
                      child: Text(
                        Categories.label(c),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  )
                  .toList(),
              onChanged: (v) => setState(() => _category = v!),
            ),
            const SizedBox(height: 16),

            // Catatan / deskripsi
            TextFormField(
              controller: _noteCtrl,
              style: WargaType.body,
              decoration: const InputDecoration(
                labelText: 'Catatan',
                hintText: 'mis. Penjualan 12 porsi nasi goreng',
              ),
            ),
            const SizedBox(height: 16),

            // Tanggal
            InkWell(
              onTap: _pickDate,
              borderRadius: BorderRadius.circular(WargaTheme.radiusControl),
              child: InputDecorator(
                decoration: const InputDecoration(
                  labelText: 'Tanggal',
                  suffixIcon: Icon(Icons.calendar_today_outlined),
                ),
                child: Text(
                  Formatter.tanggal(_dateToIso(_date)),
                  style: WargaType.body,
                ),
              ),
            ),
            const SizedBox(height: 24),

            // Tombol simpan
            FilledButton(
              onPressed: _save,
              child: Text(_isEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'),
            ),
          ],
        ),
      ),
    );
  }
}
