import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'reading_preferences_screen.dart';
import 'storage_management_screen.dart';
import '../daily_hymn_notification_screen.dart';
import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/theme_provider.dart';
import '../../home/data/home_display_settings_provider.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final themeMode = ref.watch(themeProvider);
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final homeSettings = ref.watch(homeDisplaySettingsProvider);
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(isOromo ? 'Qindaa\'ina' : 'ቅንብሮች'),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          // Appearance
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
                  title: isOromo ? 'Ifa' : 'የብርሃን ገጽታ',
                  subtitle: isOromo ? 'Bifa ifaa fayyadami' : 'የብርሃን ገጽታን ይጠቀሙ',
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
                  title: isOromo ? 'Dukkana' : 'ጨለማ ገጽታ',
                  subtitle: isOromo
                      ? 'Bifa dukkanaa fayyadami'
                      : 'ጨለማ ገጽታን ይጠቀሙ',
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
                  subtitle: isOromo
                      ? 'Bifa meeshaa hordofi'
                      : 'የመሣሪያዎን የገጽታ ቅንብር ይከተሉ',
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

          // App language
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
                    isOromo ? 'Afaan Amaaraa' : 'የመተግበሪያውን ቋንቋ ወደ አማርኛ ይቀይሩ',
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
                        : 'የመተግበሪያውን ቋንቋ ወደ Afaan Oromoo ይቀይሩ',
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

          // Reading preferences
          _sectionTitle(
            isOromo ? 'Qindaa\'ina Dubbisaa' : 'የንባብ ቅንብሮች',
            Icons.menu_book_rounded,
            colors.primary,
          ),
          const SizedBox(height: 10),
          Card(
            child: ListTile(
              leading: Icon(Icons.text_fields_rounded, color: colors.primary),
              title: Text(isOromo ? 'Qindaa\'ina Dubbisaa' : 'የንባብ ቅንብሮች'),
              subtitle: Text(
                isOromo
                    ? 'Hammamtaa qubee fi fageenya sararaa jijjiiri'
                    : 'የፊደል መጠንንና የመስመሮችን ክፍተት ያስተካክሉ',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => const ReadingPreferencesScreen(),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 28),

          // Home display settings
          _sectionTitle(
            isOromo ? 'Mul\'ata Fuula Jalqabaa' : 'የመነሻ ገጽ ማሳያ',
            Icons.home_outlined,
            colors.primary,
          ),
          const SizedBox(height: 10),
          Card(
            child: Column(
              children: [
                SwitchListTile(
                  secondary: Icon(
                    Icons.auto_awesome_rounded,
                    color: colors.primary,
                  ),
                  title: Text(
                    isOromo ? 'Faarfannaa Guyyaa agarsiisi' : 'የዕለቱን መዝሙሮች አሳይ',
                  ),
                  subtitle: Text(
                    isOromo
                        ? 'Faarfannaa ganamaa fi galgalaa fuula jalqabaa irratti agarsiisi'
                        : 'የጠዋትና የማታ መዝሙሮችን በመነሻ ገጽ ላይ ያሳዩ',
                  ),
                  value: homeSettings.showDailyHymns,
                  onChanged: (value) {
                    ref
                        .read(homeDisplaySettingsProvider.notifier)
                        .setDailyHymnsVisible(value);
                  },
                ),
                const Divider(height: 1),
                SwitchListTile(
                  secondary: Icon(Icons.history_rounded, color: colors.primary),
                  title: Text(
                    isOromo
                        ? 'Faarfannaa dhiheenya dubbifaman agarsiisi'
                        : 'በቅርቡ የተነበቡ መዝሙሮችን አሳይ',
                  ),
                  subtitle: Text(
                    isOromo
                        ? 'Faarfannaa dhiheenya dubbifte agarsiisi'
                        : 'በቅርቡ ያነበቧቸውን መዝሙሮች በመነሻ ገጽ ላይ ያሳዩ',
                  ),
                  value: homeSettings.showRecentHymns,
                  onChanged: (value) {
                    ref
                        .read(homeDisplaySettingsProvider.notifier)
                        .setRecentHymnsVisible(value);
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 28),

          // Daily hymn notifications
          _sectionTitle(
            isOromo ? 'Beeksisa Faarfannaa Guyyaa' : 'የዕለት መዝሙር ማሳወቂያ',
            Icons.notifications_active_outlined,
            colors.primary,
          ),
          const SizedBox(height: 10),
          Card(
            child: ListTile(
              leading: Icon(
                Icons.notifications_outlined,
                color: colors.primary,
              ),
              title: Text(isOromo ? 'Qindaa\'ina beeksisaa' : 'የማሳወቂያ ቅንብሮች'),
              subtitle: Text(
                isOromo
                    ? 'Beeksisa ganamaa fi galgalaa'
                    : 'የጠዋትና የማታ ማሳወቂያዎችን ያስተካክሉ',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => const DailyHymnNotificationScreen(),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 28),

          // Storage management
          _sectionTitle(
            isOromo ? 'Bulchiinsa Kuusaa' : 'የማከማቻ አስተዳደር',
            Icons.storage_rounded,
            colors.primary,
          ),
          const SizedBox(height: 10),
          Card(
            child: ListTile(
              leading: Icon(Icons.sd_storage_outlined, color: colors.primary),
              title: Text(isOromo ? 'Kuusaa App' : 'የማከማቻ መጠን'),
              subtitle: Text(
                isOromo
                    ? 'Hammamtaa kuusaa faarfannaa fi yaadannoo ilaali'
                    : 'የመዝሙርና የማስታወሻ ዳታቤዝ መጠንን ይመልከቱ',
              ),
              trailing: const Icon(Icons.chevron_right_rounded),
              onTap: () {
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => const StorageManagementScreen(),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 28),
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
