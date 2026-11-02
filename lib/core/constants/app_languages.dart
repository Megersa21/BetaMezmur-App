enum AppLanguage { oromo, amharic }

extension AppLanguageExtension on AppLanguage {
  String get code {
    switch (this) {
      case AppLanguage.oromo:
        return 'om';
      case AppLanguage.amharic:
        return 'am';
    }
  }

  String get displayName {
    switch (this) {
      case AppLanguage.oromo:
        return 'Afaan Oromoo';
      case AppLanguage.amharic:
        return 'አማርኛ';
    }
  }

  String get nativeName => displayName;
}
