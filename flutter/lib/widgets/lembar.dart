import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/warga_theme.dart';
import '../utils/formatter.dart';
import 'amount.dart';
import 'guilloche_line.dart';

// Signature component: the day's profit on a denomination field, with a
// guilloche line that fills toward the target mark. Place it inside a
// FieldHeader (white text on the field colour).
class Lembar extends StatelessWidget {
  const Lembar({
    super.key,
    required this.label,
    required this.untung,
    required this.target,
  });

  /// e.g. "Untung hari ini"
  final String label;
  final double untung;

  /// Target for the same period; 0 or less hides the target line.
  final double target;

  @override
  Widget build(BuildContext context) {
    final hasTarget = target > 0;
    final ratio = hasTarget ? math.max(0, untung) / target : 0.0;
    // Leave room past the mark so an over-target day still reads as "beyond"
    final scaleMax = hasTarget
        ? math.max(target * 1.25, math.max(0.0, untung))
        : 1.0;
    final fill = hasTarget ? math.max(0.0, untung) / scaleMax : 0.0;
    final mark = hasTarget ? target / scaleMax : null;
    final muted = WargaType.style(14, 400, 1.4, color: Warna.onFieldMuted);

    return Semantics(
      container: true,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: WargaType.style(16, 600, 1.4, color: Warna.onFieldMuted),
          ),
          const SizedBox(height: 8),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Amount(
              untung,
              size: AmountSize.lembar,
              color: Warna.onField,
            ),
          ),
          const SizedBox(height: 8),
          if (hasTarget)
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(
                  child: Text(
                    '${ratio >= 1 ? 'Tembus target' : 'dari target'} ${Formatter.rupiah(target)}',
                    style: muted,
                  ),
                ),
                Text(
                  '${(ratio * 100).round()}%',
                  style: WargaType.amountNote.copyWith(color: Warna.onField),
                ),
              ],
            )
          else
            Text('Atur target harian di menu Setting.', style: muted),
          const SizedBox(height: 10),
          GuillocheLine(fill: fill, mark: mark),
        ],
      ),
    );
  }
}
