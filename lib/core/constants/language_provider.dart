import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app_languages.dart';

final languageProvider = NotifierProvider<LanguageNotifier, AppLanguage>(
  LanguageNotifier.new,
);

class LanguageNotifier extends Notifier<AppLanguage> {
  static const String _languageKey = 'app_language';

  bool _userChangedLanguage = false;

  @override
  AppLanguage build() {
    _loadSavedLanguage();
    return AppLanguage.oromo;
  }

  Future<void> _loadSavedLanguage() async {
    final preferences = await SharedPreferences.getInstance();
    final savedLanguage = preferences.getString(_languageKey);

    if (!ref.mounted || _userChangedLanguage) return;

    state = savedLanguage == 'am' ? AppLanguage.amharic : AppLanguage.oromo;
  }

  Future<void> changeLanguage(AppLanguage language) async {
    _userChangedLanguage = true;
    state = language;

    final preferences = await SharedPreferences.getInstance();

    await preferences.setString(_languageKey, language.code);
  }
}
