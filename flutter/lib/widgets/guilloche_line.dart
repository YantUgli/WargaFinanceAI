import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme/warga_theme.dart';

// The signature line: a faint guilloche across the field, drawn solid up to
// the current value, with a target mark. Same math as frontend/lib/guilloche.ts.
// Decorative: the figure and percentage next to it carry the information.
class GuillocheLine extends StatelessWidget {
  const GuillocheLine({
    super.key,
    required this.fill,
    this.mark,
    this.color = Warna.onField,
  });

  /// 0..1 share of the line drawn solid.
  final double fill;

  /// 0..1 position of the target mark; null for no mark.
  final double? mark;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.of(context).disableAnimations;
    return ExcludeSemantics(
      child: SizedBox(
        height: 22,
        width: double.infinity,
        child: TweenAnimationBuilder<double>(
          tween: Tween(end: fill.clamp(0.0, 1.0)),
          duration: reduceMotion
              ? Duration.zero
              : const Duration(milliseconds: 300),
          curve: WargaTheme.easeOutQuint,
          builder: (context, value, _) => CustomPaint(
            painter: _GuillochePainter(fill: value, mark: mark, color: color),
          ),
        ),
      ),
    );
  }
}

class _Wave {
  const _Wave(this.amplitude, this.phase, this.weight);
  final double amplitude;
  final double phase;
  final double weight;
}

const _waves = [
  _Wave(1, 0, 1),
  _Wave(1, math.pi, 1),
  _Wave(0.62, math.pi / 2, 0.6),
  _Wave(0.62, 3 * math.pi / 2, 0.6),
];

const double _wavelength = 26;

class _GuillochePainter extends CustomPainter {
  _GuillochePainter({
    required this.fill,
    required this.mark,
    required this.color,
  });

  final double fill;
  final double? mark;
  final Color color;

  void _paintWaves(Canvas canvas, Size size, Color c) {
    final mid = size.height / 2;
    for (final w in _waves) {
      final amp = (size.height / 2 - 1) * w.amplitude;
      final path = Path();
      for (double x = 0; x <= size.width + 0.001; x += 2) {
        final y = mid + amp * math.sin(2 * math.pi * x / _wavelength + w.phase);
        if (x == 0) {
          path.moveTo(x, y);
        } else {
          path.lineTo(x, y);
        }
      }
      canvas.drawPath(
        path,
        Paint()
          ..color = c
          ..style = PaintingStyle.stroke
          ..strokeWidth = w.weight * 1.1
          ..isAntiAlias = true,
      );
    }
  }

  @override
  void paint(Canvas canvas, Size size) {
    // Faint layer: the whole scale
    _paintWaves(canvas, size, color.withValues(alpha: 0.3));

    // Solid layer up to the value
    canvas.save();
    canvas.clipRect(Rect.fromLTWH(0, 0, size.width * fill, size.height));
    _paintWaves(canvas, size, color);
    canvas.restore();

    // Target mark
    final m = mark;
    if (m != null) {
      final x = size.width * m.clamp(0.0, 1.0);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x - 1.5, -4, 3, size.height + 8),
          const Radius.circular(1.5),
        ),
        Paint()..color = color,
      );
    }
  }

  @override
  bool shouldRepaint(_GuillochePainter old) =>
      old.fill != fill || old.mark != mark || old.color != color;
}
