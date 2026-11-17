import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../mezmur/data/recent_hymns_provider.dart';
import '../../mezmur/data/reading_preferences_provider.dart';

class ReadingPreferencesScreen extends ConsumerWidget {
  const ReadingPreferencesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final preferences = ref.watch(readingPreferencesProvider);
    final notifier = ref.read(readingPreferencesProvider.notifier);
    final recentEnabled = ref.watch(recentHymnsEnabledProvider);
    final recentHymns = ref.watch(recentHymnsProvider);
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(isOromo ? 'Qindaa\'ina Dubbisaa' : 'የንባብ ቅንብሮች'),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          _sectionTitle(
            isOromo ? 'Hammamtaa qubee' : 'የፊደል መጠን',
            Icons.format_size_rounded,
            colors.primary,
          ),
          const SizedBox(height: 8),

          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Row(
                    children: [
                      Text(
                        isOromo ? 'Xiqqaa' : 'ትንሽ',
                        style: TextStyle(color: colors.onSurfaceVariant),
                      ),
                      const Spacer(),
                      Text(
                        '${preferences.fontSize.toInt()}',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: colors.primary,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        isOromo ? 'Guddaa' : 'ትልቅ',
                        style: TextStyle(color: colors.onSurfaceVariant),
                      ),
                    ],
                  ),
                  Slider(
                    value: preferences.fontSize,
                    min: 10,
                    max: 30,
                    divisions: 20,
                    label: preferences.fontSize.toInt().toString(),
                    onChanged: notifier.updateFontSize,
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 24),

          _sectionTitle(
            isOromo ? 'Fageenya sararaa' : 'የመስመር ክፍተት',
            Icons.format_line_spacing_rounded,
            colors.primary,
          ),
          const SizedBox(height: 8),

          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  Row(
                    children: [
                      Text(
                        isOromo ? 'Dhiphaa' : 'ጠባብ',
                        style: TextStyle(color: colors.onSurfaceVariant),
                      ),
                      const Spacer(),
                      Text(
                        preferences.lineSpacing.toStringAsFixed(2),
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: colors.primary,
                        ),
                      ),
                      const Spacer(),
                      Text(
                        isOromo ? 'Bal\'aa' : 'ሰፊ',
                        style: TextStyle(color: colors.onSurfaceVariant),
                      ),
                    ],
                  ),
                  Slider(
                    value: preferences.lineSpacing,
                    min: 1.2,
                    max: 2.5,
                    divisions: 13,
                    label: preferences.lineSpacing.toStringAsFixed(2),
                    onChanged: notifier.updateLineSpacing,
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 24),

          _sectionTitle(
            isOromo ? 'Qindaa\'ina barruu' : 'የጽሑፍ አሰላለፍ',
            Icons.format_align_center_rounded,
            colors.primary,
          ),
          const SizedBox(height: 8),

          Card(
            child: Column(
              children: [
                _alignmentOption(
                  context: context,
                  title: isOromo ? 'Giddugaleessa' : 'መሃል',
                  icon: Icons.format_align_center_rounded,
                  value: TextAlign.center,
                  selected: preferences.textAlignment,
                  onTap: () {
                    notifier.updateTextAlignment(TextAlign.center);
                  },
                ),
                const Divider(height: 1),
                _alignmentOption(
                  context: context,
                  title: isOromo ? 'Bitaa' : 'ግራ',
                  icon: Icons.format_align_left_rounded,
                  value: TextAlign.left,
                  selected: preferences.textAlignment,
                  onTap: () {
                    notifier.updateTextAlignment(TextAlign.left);
                  },
                ),
                const Divider(height: 1),
                _alignmentOption(
                  context: context,
                  title: isOromo ? 'Walqixa' : 'ሙሉ አሰላለፍ',
                  icon: Icons.format_align_justify_rounded,
                  value: TextAlign.justify,
                  selected: preferences.textAlignment,
                  onTap: () {
                    notifier.updateTextAlignment(TextAlign.justify);
                  },
                ),
              ],
            ),
          ),

          _sectionTitle(
            isOromo ? 'Seenaa dubbisaa' : 'የንባብ ታሪክ',
            Icons.history_rounded,
            colors.primary,
          ),
          const SizedBox(height: 8),

          Card(
            child: SwitchListTile(
              value: recentEnabled,
              onChanged: (value) {
                ref.read(recentHymnsEnabledProvider.notifier).setEnabled(value);
              },
              secondary: Icon(Icons.history_rounded, color: colors.primary),
              title: Text(
                isOromo
                    ? 'Faarfannaawwan dhiheenya dubbifaman'
                    : 'በቅርቡ የተነበቡ መዝሙሮች',
              ),
              subtitle: Text(
                recentEnabled
                    ? (isOromo
                          ? 'Seenaa dubbisaa ni kuufama.'
                          : 'የንባብ ታሪክ ይቀመጣል።')
                    : (isOromo ? 'Amma hin hojjetu.' : 'አሁን ጠፍቷል።'),
              ),
              activeThumbColor: colors.primary,
            ),
          ),

          if (recentHymns.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 8),
              child: OutlinedButton.icon(
                onPressed: () async {
                  final confirmed = await showDialog<bool>(
                    context: context,
                    builder: (dialogContext) => AlertDialog(
                      title: Text(isOromo ? 'Seenaa haquu?' : 'የንባብ ታሪክ ይጥፋ?'),
                      content: Text(
                        isOromo
                            ? 'Seenaa dubbisaa hunda haquu barbaadduu?'
                            : 'ሁሉንም የንባብ ታሪክ ማጥፋት ይፈልጋሉ?',
                      ),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(dialogContext, false),
                          child: Text(isOromo ? 'Dhiisi' : 'ሰርዝ'),
                        ),
                        FilledButton(
                          onPressed: () => Navigator.pop(dialogContext, true),
                          child: Text(isOromo ? 'Haqi' : 'አጥፋ'),
                        ),
                      ],
                    ),
                  );

                  if (confirmed == true) {
                    await ref.read(recentHymnsProvider.notifier).clearHistory();
                  }
                },
                icon: const Icon(Icons.delete_outline_rounded),
                label: Text(isOromo ? 'Seenaa dubbisaa haqi' : 'የንባብ ታሪክ አጥፋ'),
                style: OutlinedButton.styleFrom(foregroundColor: colors.error),
              ),
            ),

          const SizedBox(height: 24),

          const SizedBox(height: 24),

          const SizedBox(height: 24),

          OutlinedButton.icon(
            onPressed: () => _confirmReset(context, notifier, isOromo),
            icon: const Icon(Icons.restart_alt_rounded),
            label: Text(
              isOromo ? 'Qindaa\'ina duraanii deebisi' : 'ወደ ነባሪ ቅንብር መመለስ',
            ),
            style: OutlinedButton.styleFrom(
              foregroundColor: colors.error,
              minimumSize: const Size(double.infinity, 48),
              side: BorderSide(color: colors.error.withValues(alpha: 0.5)),
            ),
          ),

          const SizedBox(height: 20),
        ],
      ),
    );
  }

  Future<void> _confirmReset(
    BuildContext context,
    ReadingPreferencesNotifier notifier,
    bool isOromo,
  ) async {
    final colors = Theme.of(context).colorScheme;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(isOromo ? 'Qindaa\'ina deebisuu?' : 'ቅንብሮችን ይመልሱ?'),
        content: Text(
          isOromo
              ? 'Qindaa\'inni dubbisaa gara isa duriitti ni deebi\'a.'
              : 'የንባብ ቅንብሮች ወደ ነባሪው ይመለሳሉ።',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: Text(isOromo ? 'Dhiisi' : 'ሰርዝ'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(isOromo ? 'Deebisi' : 'መልስ'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await notifier.resetPreferences();

      if (!context.mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Qindaa\'inni duraanii deebifameera'
                : 'ቅንብሮች ወደ ነባሪው ተመልሰዋል',
          ),
          backgroundColor: colors.primary,
          behavior: SnackBarBehavior.floating,
        ),
      );
    }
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

  Widget _alignmentOption({
    required BuildContext context,
    required String title,
    required IconData icon,
    required TextAlign value,
    required TextAlign selected,
    required VoidCallback onTap,
  }) {
    final colors = Theme.of(context).colorScheme;
    final isSelected = value == selected;

    return ListTile(
      leading: Icon(icon, color: colors.primary),
      title: Text(title),
      trailing: isSelected
          ? Icon(Icons.check_circle_rounded, color: colors.primary)
          : Icon(Icons.circle_outlined, color: colors.outline),
      onTap: onTap,
    );
  }
}
