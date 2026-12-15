import 'package:flutter/material.dart';

import '../theme/warga_theme.dart';
import '../utils/formatter.dart';

enum AmountSize { lembar, row, note }

// Money figure: Archivo expanded, tabular, in one of three fixed sizes.
// "Rp" is set smaller at wdth 112 and stays readable (>= 12px).
class Amount extends StatelessWidget {
  const Amount(
    this.value, {
    super.key,
    this.size = AmountSize.row,
    this.signed = false,
    this.color,
    this.textAlign,
  });

  final num value;
  final AmountSize size;

  /// Show "+" for positive values (money in); negatives always show "−".
  final bool signed;
  final Color? color;
  final TextAlign? textAlign;

  @override
  Widget build(BuildContext context) {
    final base = switch (size) {
      AmountSize.lembar => WargaType.amountLembar,
      AmountSize.row => WargaType.amountRow,
      AmountSize.note => WargaType.amountNote,
    };
    final style = base.copyWith(
      color: color ?? DefaultTextStyle.of(context).style.color,
    );
    final unitScale = switch (size) {
      AmountSize.lembar => 0.5,
      AmountSize.row => 0.75,
      AmountSize.note => 0.8,
    };
    final sign = value < 0 ? '−' : (signed && value > 0 ? '+' : '');

    return Text.rich(
      TextSpan(
        children: [
          TextSpan(text: sign),
          TextSpan(
            text: 'Rp',
            style: TextStyle(
              fontSize: style.fontSize! * unitScale,
              fontWeight: FontWeight.w700,
              fontVariations: const [
                FontVariation('wght', 700),
                FontVariation('wdth', 112),
              ],
            ),
          ),
          TextSpan(text: ' ${Formatter.angka(value)}'),
        ],
      ),
      style: style,
      textAlign: textAlign,
      maxLines: 1,
      softWrap: false,
    );
  }
}
