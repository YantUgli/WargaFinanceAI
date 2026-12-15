import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../theme/warga_theme.dart';

// The top of a tab with a denomination field: the whole block, status bar
// included, is the tab's colour (ColorScheme.primary of the per-tab Theme).
class FieldHeader extends StatelessWidget {
  const FieldHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.child,
    this.trailing,
    this.leading,
  });

  final String title;
  final String? subtitle;

  /// Optional content under the title, e.g. the Lembar.
  final Widget? child;
  final Widget? trailing;

  /// Optional widget before the title, e.g. a back button on a pushed screen.
  final Widget? leading;

  @override
  Widget build(BuildContext context) {
    final field = Theme.of(context).colorScheme.primary;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light.copyWith(
        statusBarColor: Colors.transparent,
      ),
      child: Material(
        color: field,
        child: SafeArea(
          bottom: false,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    ?leading,
                    Expanded(
                      child: Semantics(
                        header: true,
                        child: Text(
                          title,
                          style: WargaType.headline.copyWith(
                            color: Warna.onField,
                          ),
                        ),
                      ),
                    ),
                    ?trailing,
                  ],
                ),
                if (subtitle != null && subtitle!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle!,
                    style: WargaType.style(
                      16,
                      400,
                      1.4,
                      color: Warna.onFieldMuted,
                    ),
                  ),
                ],
                if (child != null) ...[const SizedBox(height: 20), child!],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// Section heading on paper ("Hitungan hari ini", "Uang per kategori").
class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key, this.trailing});

  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.baseline,
        textBaseline: TextBaseline.alphabetic,
        children: [
          Expanded(
            child: Semantics(
              header: true,
              child: Text(text, style: WargaType.title),
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

// A white sheet on paper: no border, no shadow, 16px radius.
class PaperSheet extends StatelessWidget {
  const PaperSheet({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.color,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: color,
      child: Padding(padding: padding, child: child),
    );
  }
}
