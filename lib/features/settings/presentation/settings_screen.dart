import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/theme_provider.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeProvider);
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(isOromo ? 'Qindaa\'ina' : 'ቅንብሮች'),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          _sectionTitle(
            isOromo ? 'Bifa App' : 'የመተግበሪያ ገጽታ',
            Icons.palette_outlined,
            colors.primary,
          ),
          const SizedBox(height: 10),

          Card(
            child: Column(
              children: [
                _themeOption(
                  context: context,
                  title: isOromo ? 'Ifa' : 'ብርሃን',
                  subtitle: isOromo ? 'Bifa ifaa fayyadami' : 'ቀላል ገጽታ ተጠቀም',
                  icon: Icons.light_mode_outlined,
                  value: ThemeMode.light,
                  selected: themeMode,
                  onTap: () {
                    ref
                        .read(themeProvider.notifier)
                        .changeTheme(ThemeMode.light);
                  },
                ),
                const Divider(height: 1),
                _themeOption(
                  context: context,
                  title: isOromo ? 'Dukkana' : 'ጨለማ',
                  subtitle: isOromo
                      ? 'Bifa dukkanaa fayyadami'
                      : 'ጨለማ ገጽታ ተጠቀም',
                  icon: Icons.dark_mode_outlined,
                  value: ThemeMode.dark,
                  selected: themeMode,
                  onTap: () {
                    ref
                        .read(themeProvider.notifier)
                        .changeTheme(ThemeMode.dark);
                  },
                ),
                const Divider(height: 1),
                _themeOption(
                  context: context,
                  title: isOromo ? 'Sirna bilbilaa' : 'የስርዓት ገጽታ',
                  subtitle: isOromo ? 'Bifa meeshaa hordofi' : 'የስልኩን ገጽታ ተከተል',
                  icon: Icons.settings_suggest_outlined,
                  value: ThemeMode.system,
                  selected: themeMode,
                  onTap: () {
                    ref
                        .read(themeProvider.notifier)
                        .changeTheme(ThemeMode.system);
                  },
                ),
              ],
            ),
          ),

          const SizedBox(height: 28),

          _sectionTitle(
            isOromo ? 'Afaan App' : 'የመተግበሪያ ቋንቋ',
            Icons.language_rounded,
            colors.primary,
          ),
          const SizedBox(height: 10),

          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Text('🇪🇹', style: TextStyle(fontSize: 25)),
                  title: const Text('አማርኛ'),
                  subtitle: Text(
                    isOromo ? 'Afaan Amaaraa' : 'የመተግበሪያ ቋንቋ አማርኛ ያድርጉ',
                  ),
                  trailing: language == AppLanguage.amharic
                      ? Icon(Icons.check_circle, color: colors.primary)
                      : null,
                  onTap: () {
                    ref
                        .read(languageProvider.notifier)
                        .changeLanguage(AppLanguage.amharic);
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Text('🇪🇹', style: TextStyle(fontSize: 25)),
                  title: const Text('Afaan Oromoo'),
                  subtitle: Text(
                    isOromo
                        ? 'Afaan App Afaan Oromoo godhi'
                        : 'የመተግበሪያ ቋንቋ Afaan Oromoo ያድርጉ',
                  ),
                  trailing: language == AppLanguage.oromo
                      ? Icon(Icons.check_circle, color: colors.primary)
                      : null,
                  onTap: () {
                    ref
                        .read(languageProvider.notifier)
                        .changeLanguage(AppLanguage.oromo);
                  },
                ),
              ],
            ),
          ),

          const SizedBox(height: 28),

          _sectionTitle(
            isOromo ? 'Waa\'ee' : 'ስለ መተግበሪያው',
            Icons.info_outline_rounded,
            colors.primary,
          ),
          const SizedBox(height: 10),

          Card(
            child: ListTile(
              leading: Icon(Icons.auto_stories_rounded, color: colors.primary),
              title: const Text('BetaMezmur'),
              subtitle: Text(
                isOromo ? 'Faarfannaa dubbisuuf app' : 'የመዝሙር ማንበቢያ መተግበሪያ',
              ),
              trailing: const Text('Version 1.0.0'),
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionTitle(String title, IconData icon, Color color) {
    return Row(
      children: [
        Icon(icon, color: color, size: 22),
        const SizedBox(width: 10),
        Text(
          title,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
        ),
      ],
    );
  }

  Widget _themeOption({
    required BuildContext context,
    required String title,
    required String subtitle,
    required IconData icon,
    required ThemeMode value,
    required ThemeMode selected,
    required VoidCallback onTap,
  }) {
    final colors = Theme.of(context).colorScheme;
    final isSelected = value == selected;

    return ListTile(
      leading: Icon(icon, color: colors.primary),
      title: Text(title),
      subtitle: Text(subtitle),
      trailing: isSelected
          ? Icon(Icons.check_circle_rounded, color: colors.primary)
          : Icon(Icons.circle_outlined, color: colors.outline),
      onTap: onTap,
    );
  }
}
