import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../mezmur/data/daily_hymn_notification_provider.dart';
import '../mezmur/providers/content_all_hymns_provider.dart';
import 'daily_hymn_notification_service.dart';

class DailyHymnNotificationScreen extends ConsumerStatefulWidget {
  const DailyHymnNotificationScreen({super.key});

  @override
  ConsumerState<DailyHymnNotificationScreen> createState() =>
      _DailyHymnNotificationScreenState();
}

class _DailyHymnNotificationScreenState
    extends ConsumerState<DailyHymnNotificationScreen> {
  bool _isUpdating = false;

  Future<void> _updateNotification({
    required bool isMorning,
    required bool enabled,
  }) async {
    if (_isUpdating) return;

    setState(() => _isUpdating = true);

    final language = ref.read(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final service = DailyHymnNotificationService.instance;

    try {
      if (enabled) {
        await service.initialize(onNotificationTap: (_) {});

        final permissionGranted = await service.requestPermissions();

        if (!permissionGranted) {
          if (!mounted) return;

          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                isOromo
                    ? 'Hayyamni beeksisaa hin kennamne.'
                    : 'የማሳወቂያ ፈቃድ አልተሰጠም።',
              ),
            ),
          );

          return;
        }
      }

      final notifier = ref.read(dailyHymnNotificationProvider.notifier);

      if (isMorning) {
        await notifier.setMorningEnabled(enabled);
      } else {
        await notifier.setEveningEnabled(enabled);
      }

      final settings = ref.read(dailyHymnNotificationProvider);
      final hymns = await ref.read(contentAllHymnsProvider.future);

      await service.syncNotifications(
        morningEnabled: settings.morningEnabled,
        eveningEnabled: settings.eveningEnabled,
        isOromo: isOromo,
        hymns: hymns,
      );
    } catch (error, stackTrace) {
      debugPrint('Daily Hymn notification update failed: $error');
      debugPrintStack(stackTrace: stackTrace);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              isOromo
                  ? 'Beeksisa jijjiiruun hin danda\'amne.'
                  : 'የማሳወቂያ ቅንብሩን መቀየር አልተቻለም።',
            ),
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() => _isUpdating = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final settings = ref.watch(dailyHymnNotificationProvider);
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(isOromo ? 'Beeksisa Faarfannaa Guyyaa' : 'የዕለት መዝሙር ማሳወቂያ'),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(
                    Icons.notifications_active_outlined,
                    color: colors.primary,
                    size: 28,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      isOromo
                          ? 'Beeksisa ganamaa fi galgalaa argadhu. Yeroo barbaadde tokko tokkoon banachuu ykn cufuu dandeessa.'
                          : 'የጠዋትና የማታ ዕለታዊ የመዝሙር ማሳወቂያዎችን ያግኙ። እያንዳንዱን በተናጠል ማብራት ወይም ማጥፋት ይችላሉ።',
                      style: const TextStyle(height: 1.5),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          Text(
            isOromo ? 'Yeroo beeksisaa' : 'የማሳወቂያ ሰዓት',
            style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 10),
          Card(
            child: Column(
              children: [
                SwitchListTile(
                  secondary: Icon(
                    Icons.wb_sunny_outlined,
                    color: colors.primary,
                  ),
                  title: Text(isOromo ? 'Faaruu Ganamaa' : 'የጠዋት መዝሙር'),
                  subtitle: Text(isOromo ? 'Ganama 6:00' : 'ጠዋት 6:00'),
                  value: settings.morningEnabled,
                  onChanged: _isUpdating
                      ? null
                      : (value) => _updateNotification(
                          isMorning: true,
                          enabled: value,
                        ),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  secondary: Icon(
                    Icons.nightlight_outlined,
                    color: colors.primary,
                  ),
                  title: Text(isOromo ? 'Faaruu Galgalaa' : 'የማታ መዝሙር'),
                  subtitle: Text(isOromo ? 'Galgala 6:00' : 'ማታ 6:00'),
                  value: settings.eveningEnabled,
                  onChanged: _isUpdating
                      ? null
                      : (value) => _updateNotification(
                          isMorning: false,
                          enabled: value,
                        ),
                ),
              ],
            ),
          ),
          if (_isUpdating) ...[
            const SizedBox(height: 20),
            const Center(child: CircularProgressIndicator()),
          ],
        ],
      ),
    );
  }
}
