import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

// "Warna Uang" design tokens, ported from DESIGN.md / frontend globals.css.
// Banknote paper ground, blue-black ink, one rupiah denomination colour per
// tab. Light only: the warung counter is always lit.
class Warna {
  Warna._();

  // Surfaces and ink
  static const Color paper = Color(0xFFF3F5F1); // banknote paper
  static const Color sheet = Color(0xFFFFFFFF); // receipts, rows, inputs
  static const Color paperSunk = Color(0xFFE8ECE5); // disabled, empty tracks
  static const Color ink = Color(0xFF1A2230); // blue-black ink
  static const Color inkMuted = Color(0xFF4A5466); // secondary text
  static const Color line = Color(0xFFD5DBD2); // dividers
  static const Color lineStrong = Color(0xFF7D8779); // input borders

  // Money direction
  static const Color income = Color(0xFF1B7047); // Rp20.000 green
  static const Color incomeTint = Color(0xFFE2F0E8);
  static const Color expense = Color(0xFFC0262D); // Rp100.000 red
  static const Color expenseTint = Color(0xFFF8E4E4);

  // Text on a denomination field
  static const Color onField = Color(0xFFFFFFFF);
  static const Color onFieldMuted = Color(0xDBFFFFFF); // white at 86%
}

// One rupiah denomination: the full field colour of a tab.
class Denomination {
  const Denomination(this.field, this.deep, this.tint);

  final Color field;
  final Color deep;
  final Color tint;

  static const catat = Denomination(
    Color(0xFF1F5FA8),
    Color(0xFF174A85),
    Color(0xFFE4ECF6),
  ); // Rp50.000 blue
  static const bukukas = Denomination(
    Color(0xFF6B3FA0),
    Color(0xFF55307F),
    Color(0xFFEEE8F5),
  ); // Rp10.000 purple
  static const belajar = Denomination(
    Color(0xFF7A5B26),
    Color(0xFF5F461C),
    Color(0xFFF2ECE0),
  ); // Rp5.000 brown
}

// Tokens that ColorScheme has no slot for.
@immutable
class WargaColors extends ThemeExtension<WargaColors> {
  const WargaColors({
    required this.field,
    required this.fieldDeep,
    required this.fieldTint,
  });

  final Color field;
  final Color fieldDeep;
  final Color fieldTint;

  Color get income => Warna.income;
  Color get incomeTint => Warna.incomeTint;
  Color get expense => Warna.expense;
  Color get expenseTint => Warna.expenseTint;

  @override
  WargaColors copyWith({Color? field, Color? fieldDeep, Color? fieldTint}) =>
      WargaColors(
        field: field ?? this.field,
        fieldDeep: fieldDeep ?? this.fieldDeep,
        fieldTint: fieldTint ?? this.fieldTint,
      );

  @override
  WargaColors lerp(WargaColors? other, double t) {
    if (other == null) return this;
    return WargaColors(
      field: Color.lerp(field, other.field, t)!,
      fieldDeep: Color.lerp(fieldDeep, other.fieldDeep, t)!,
      fieldTint: Color.lerp(fieldTint, other.fieldTint, t)!,
    );
  }
}

extension WargaContext on BuildContext {
  WargaColors get warna => Theme.of(this).extension<WargaColors>()!;
}

// Type: Archivo, one variable family. The bundled font has wght and wdth
// axes; weight is always set through FontVariation so the real axis is used
// (fontWeight alone would fall back to synthetic bold).
class WargaType {
  WargaType._();

  static const String family = 'Archivo';

  static TextStyle style(
    double size,
    int weight,
    double height, {
    double width = 100,
    Color color = Warna.ink,
  }) {
    return TextStyle(
      fontFamily: family,
      fontSize: size,
      height: height,
      color: color,
      fontWeight: _weight(weight),
      fontVariations: [
        FontVariation('wght', weight.toDouble()),
        FontVariation('wdth', width),
      ],
    );
  }

  static FontWeight _weight(int w) =>
      FontWeight.values[(w ~/ 100 - 1).clamp(0, 8)];

  // Money figures: expanded (wdth 125), heavy, tabular. Three sizes only.
  static TextStyle _amount(double size, double height) =>
      style(size, 800, height, width: 125).copyWith(
        letterSpacing: -0.01 * size,
        fontFeatures: const [FontFeature.tabularFigures()],
      );

  static final TextStyle amountLembar = _amount(44, 1);
  static final TextStyle amountRow = _amount(20, 1.2);
  static final TextStyle amountNote = _amount(16, 1.3);

  static final TextStyle headline = style(24, 700, 1.25);
  static final TextStyle title = style(20, 700, 1.4);
  static final TextStyle titleSmall = style(18, 700, 1.4);
  static final TextStyle body = style(16, 400, 1.5);
  static final TextStyle bodyStrong = style(16, 600, 1.5);
  static final TextStyle label = style(14, 600, 1.4);
  static final TextStyle meta = style(14, 400, 1.4, color: Warna.inkMuted);
}

extension WargaTextStyle on TextStyle {
  // Change weight while keeping the variable axes in step.
  TextStyle weight(int w) {
    final width =
        fontVariations
            ?.firstWhere(
              (v) => v.axis == 'wdth',
              orElse: () => const FontVariation('wdth', 100),
            )
            .value ??
        100;
    return copyWith(
      fontWeight: WargaType._weight(w),
      fontVariations: [
        FontVariation('wght', w.toDouble()),
        FontVariation('wdth', width),
      ],
    );
  }
}

class WargaTheme {
  WargaTheme._();

  static const double radiusControl = 10;
  static const double radiusSheet = 16;
  static const Curve easeOutQuint = Cubic(0.22, 1, 0.36, 1);

  // Base theme (Catat blue as primary): auth and Akun.
  static final ThemeData base = forField(Denomination.catat);

  // A tab's theme: its denomination becomes ColorScheme.primary.
  static ThemeData forField(Denomination d) {
    final scheme =
        const ColorScheme(
          brightness: Brightness.light,
          primary: Color(0xFF1F5FA8),
          onPrimary: Warna.onField,
          secondary: Warna.ink,
          onSecondary: Warna.sheet,
          error: Warna.expense,
          onError: Warna.onField,
          errorContainer: Warna.expenseTint,
          onErrorContainer: Warna.expense,
          surface: Warna.paper,
          onSurface: Warna.ink,
          onSurfaceVariant: Warna.inkMuted,
          outline: Warna.lineStrong,
          outlineVariant: Warna.line,
          surfaceContainerLowest: Warna.sheet,
          surfaceContainerLow: Warna.sheet,
          surfaceContainer: Warna.sheet,
          surfaceContainerHigh: Warna.sheet,
          surfaceContainerHighest: Warna.paperSunk,
          surfaceTint: Colors.transparent,
          shadow: Warna.ink,
          inverseSurface: Warna.ink,
          onInverseSurface: Warna.sheet,
        ).copyWith(
          primary: d.field,
          primaryContainer: d.tint,
          onPrimaryContainer: Warna.ink,
          inversePrimary: d.tint,
        );

    final controlShape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(radiusControl),
    );
    final buttonText = WargaType.style(16, 700, 1.25);

    OutlineInputBorder border(Color c, [double w = 1.5]) => OutlineInputBorder(
      borderRadius: BorderRadius.circular(radiusControl),
      borderSide: BorderSide(color: c, width: w),
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorScheme: scheme,
      fontFamily: WargaType.family,
      scaffoldBackgroundColor: Warna.paper,
      canvasColor: Warna.paper,
      splashFactory: InkRipple.splashFactory,
      textTheme: TextTheme(
        displaySmall: WargaType.amountLembar,
        headlineSmall: WargaType.headline,
        titleLarge: WargaType.title,
        titleMedium: WargaType.titleSmall,
        titleSmall: WargaType.bodyStrong,
        bodyLarge: WargaType.body,
        bodyMedium: WargaType.body,
        bodySmall: WargaType.meta,
        labelLarge: WargaType.label,
        labelMedium: WargaType.label,
        labelSmall: WargaType.style(12, 600, 1.3),
      ),
      extensions: [
        WargaColors(field: d.field, fieldDeep: d.deep, fieldTint: d.tint),
      ],
      appBarTheme: AppBarTheme(
        backgroundColor: Warna.paper,
        foregroundColor: Warna.ink,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: WargaType.headline,
        systemOverlayStyle: SystemUiOverlayStyle.dark.copyWith(
          statusBarColor: Colors.transparent,
        ),
      ),
      cardTheme: CardThemeData(
        color: Warna.sheet,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusSheet),
        ),
        clipBehavior: Clip.antiAlias,
      ),
      dividerTheme: const DividerThemeData(
        color: Warna.line,
        thickness: 1,
        space: 1,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: d.field,
          foregroundColor: Warna.onField,
          disabledBackgroundColor: Warna.paperSunk,
          disabledForegroundColor: Warna.inkMuted,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20),
          shape: controlShape,
          textStyle: buttonText,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: Warna.ink,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20),
          side: const BorderSide(color: Warna.lineStrong, width: 1.5),
          shape: controlShape,
          textStyle: buttonText,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: d.field,
          minimumSize: const Size(44, 44),
          shape: controlShape,
          textStyle: WargaType.style(16, 600, 1.25),
        ),
      ),
      iconButtonTheme: IconButtonThemeData(
        style: IconButton.styleFrom(
          minimumSize: const Size(44, 44),
          foregroundColor: Warna.inkMuted,
        ),
      ),
      floatingActionButtonTheme: FloatingActionButtonThemeData(
        backgroundColor: d.field,
        foregroundColor: Warna.onField,
        elevation: 2,
        highlightElevation: 3,
        shape: controlShape,
        extendedTextStyle: buttonText,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Warna.sheet,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        labelStyle: WargaType.style(16, 400, 1.25, color: Warna.inkMuted),
        floatingLabelStyle: WargaType.style(16, 600, 1.25, color: d.field),
        hintStyle: WargaType.style(16, 400, 1.25, color: Warna.inkMuted),
        prefixStyle: WargaType.body,
        errorStyle: WargaType.style(14, 600, 1.3, color: Warna.expense),
        prefixIconColor: Warna.inkMuted,
        suffixIconColor: Warna.inkMuted,
        border: border(Warna.lineStrong),
        enabledBorder: border(Warna.lineStrong),
        focusedBorder: border(d.field, 2),
        errorBorder: border(Warna.expense),
        focusedErrorBorder: border(Warna.expense, 2),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: SegmentedButton.styleFrom(
          backgroundColor: Warna.sheet,
          foregroundColor: Warna.ink,
          selectedBackgroundColor: d.tint,
          selectedForegroundColor: Warna.ink,
          side: const BorderSide(color: Warna.lineStrong, width: 1.5),
          minimumSize: const Size(48, 48),
          textStyle: WargaType.label,
        ),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: Warna.inkMuted,
        textColor: Warna.ink,
        titleTextStyle: WargaType.body,
        subtitleTextStyle: WargaType.meta,
        minTileHeight: 56,
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: Warna.ink,
        contentTextStyle: WargaType.style(16, 400, 1.4, color: Warna.sheet),
        actionTextColor: Denomination.catat.tint,
        behavior: SnackBarBehavior.floating,
        elevation: 4,
        shape: controlShape,
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: Warna.sheet,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(radiusSheet),
        ),
        titleTextStyle: WargaType.title,
        contentTextStyle: WargaType.body,
      ),
      bottomSheetTheme: const BottomSheetThemeData(
        backgroundColor: Warna.sheet,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        dragHandleColor: Warna.lineStrong,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(radiusSheet),
          ),
        ),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(
        color: d.field,
        linearTrackColor: Warna.paperSunk,
      ),
      datePickerTheme: const DatePickerThemeData(
        backgroundColor: Warna.sheet,
        surfaceTintColor: Colors.transparent,
      ),
      popupMenuTheme: const PopupMenuThemeData(
        color: Warna.sheet,
        surfaceTintColor: Colors.transparent,
      ),
      textSelectionTheme: TextSelectionThemeData(
        cursorColor: d.field,
        selectionColor: d.tint,
        selectionHandleColor: d.field,
      ),
    );
  }

  // Per-tab themes, built once.
  static final ThemeData catat = base;
  static final ThemeData bukukas = forField(Denomination.bukukas);
  static final ThemeData belajar = forField(Denomination.belajar);
}
