import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final readingPreferencesProvider =
    NotifierProvider<ReadingPreferencesNotifier, ReadingPreferences>(
      ReadingPreferencesNotifier.new,
    );

class ReadingPreferences {
  final double fontSize;
  final double lineSpacing;
  final TextAlign textAlignment;

  const ReadingPreferences({
    this.fontSize = 17.0,
    this.lineSpacing = 1.85,
    this.textAlignment = TextAlign.center,
  });

  ReadingPreferences copyWith({
    double? fontSize,
    double? lineSpacing,
    TextAlign? textAlignment,
  }) {
    return ReadingPreferences(
      fontSize: fontSize ?? this.fontSize,
      lineSpacing: lineSpacing ?? this.lineSpacing,
      textAlignment: textAlignment ?? this.textAlignment,
    );
  }
}

class ReadingPreferencesNotifier extends Notifier<ReadingPreferences> {
  static const String _fontSizeKey = 'reader_font_size';
  static const String _lineSpacingKey = 'reader_line_spacing';
  static const String _alignmentKey = 'reader_text_alignment';

  bool _userChangedPreferences = false;

  static const ReadingPreferences defaultPreferences = ReadingPreferences();

  @override
  ReadingPreferences build() {
    _loadSavedPreferences();
    return defaultPreferences;
  }

  Future<void> _loadSavedPreferences() async {
    final preferences = await SharedPreferences.getInstance();

    if (!ref.mounted || _userChangedPreferences) return;

    final savedFontSize = preferences.getDouble(_fontSizeKey) ?? 17.0;

    final savedLineSpacing = preferences.getDouble(_lineSpacingKey) ?? 1.85;

    final savedAlignment = preferences.getString(_alignmentKey) ?? 'center';

    state = ReadingPreferences(
      fontSize: savedFontSize.clamp(10.0, 30.0),
      lineSpacing: savedLineSpacing.clamp(1.2, 2.5),
      textAlignment: _parseAlignment(savedAlignment),
    );
  }

  TextAlign _parseAlignment(String value) {
    switch (value) {
      case 'left':
        return TextAlign.left;
      case 'justify':
        return TextAlign.justify;
      default:
        return TextAlign.center;
    }
  }

  String _alignmentToString(TextAlign alignment) {
    switch (alignment) {
      case TextAlign.left:
        return 'left';
      case TextAlign.justify:
        return 'justify';
      default:
        return 'center';
    }
  }

  Future<void> updateFontSize(double value) async {
    _userChangedPreferences = true;

    final fontSize = value.clamp(10.0, 30.0);

    state = state.copyWith(fontSize: fontSize);

    final preferences = await SharedPreferences.getInstance();
    await preferences.setDouble(_fontSizeKey, fontSize);
  }

  Future<void> updateLineSpacing(double value) async {
    _userChangedPreferences = true;

    final lineSpacing = value.clamp(1.2, 2.5);

    state = state.copyWith(lineSpacing: lineSpacing);

    final preferences = await SharedPreferences.getInstance();
    await preferences.setDouble(_lineSpacingKey, lineSpacing);
  }

  Future<void> updateTextAlignment(TextAlign alignment) async {
    _userChangedPreferences = true;

    state = state.copyWith(textAlignment: alignment);

    final preferences = await SharedPreferences.getInstance();
    await preferences.setString(_alignmentKey, _alignmentToString(alignment));
  }

  Future<void> resetPreferences() async {
    _userChangedPreferences = true;

    state = defaultPreferences;

    final preferences = await SharedPreferences.getInstance();

    await preferences.remove(_fontSizeKey);
    await preferences.remove(_lineSpacingKey);
    await preferences.remove(_alignmentKey);
  }
}
