import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../mezmur/providers/content_all_hymns_provider.dart';
import '../data/download_provider.dart';

class DownloadsScreen extends ConsumerWidget {
  const DownloadsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final downloadedIds = ref.watch(downloadedHymnsProvider);
    final allHymnsAsync = ref.watch(contentAllHymnsProvider);

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        title: Text(isOromo ? 'Faarfannaawwan Buufaman' : 'የወረዱ መዝሙራት'),
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 2),
      body: SafeArea(
        child: allHymnsAsync.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (error, stackTrace) => Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Text(
                isOromo
                    ? 'Faarfannaawwan fe’uu hin dandeenye. Irra deebi’ii yaali.'
                    : 'መዝሙራትን መጫን አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppColors.error, fontSize: 14),
              ),
            ),
          ),
          data: (allHymns) {
            final downloadedHymns = allHymns
                .where((hymn) => downloadedIds.contains(hymn.id))
                .toList();

            if (downloadedHymns.isEmpty) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        width: 80,
                        height: 80,
                        decoration: const BoxDecoration(
                          color: AppColors.primaryLight,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.cloud_download_outlined,
                          size: 40,
                          color: AppColors.primary,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Text(
                        isOromo
                            ? 'Faarfannaan buufame hin jiru'
                            : 'የወረደ መዝሙር እስካሁን የለም',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: AppColors.lightText,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        isOromo
                            ? 'Mezmura kamuu yeroo dubbistan mallattoo buufataa tuquun sarara malee dubbisuuf olkaa\'adhaa.'
                            : 'መዝሙራትን በሚያነቡበት ጊዜ የማውረጃ ምልክቱን በመንካት ከመስመር ውጭ እንዲነበቡ ያስቀምጡ።',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 14,
                          color: AppColors.lightSecondaryText,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }

            return ListView.separated(
              padding: const EdgeInsets.all(20),
              itemCount: downloadedHymns.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final hymn = downloadedHymns[index];
                final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;

                return Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.03),
                        blurRadius: 8,
                        offset: const Offset(0, 3),
                      ),
                    ],
                  ),
                  child: Material(
                    color: Colors.transparent,
                    child: InkWell(
                      borderRadius: BorderRadius.circular(16),
                      onTap: () => context.push('/hymn/${hymn.id}'),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 14,
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 40,
                              height: 40,
                              decoration: const BoxDecoration(
                                color: AppColors.primaryLight,
                                shape: BoxShape.circle,
                              ),
                              child: const Center(
                                child: Icon(
                                  Icons.download_done_rounded,
                                  color: AppColors.primary,
                                  size: 22,
                                ),
                              ),
                            ),
                            const SizedBox(width: 14),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    title,
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w600,
                                      color: AppColors.lightText,
                                    ),
                                  ),
                                  if (hymn.authorOrTradition
                                      .trim()
                                      .isNotEmpty) ...[
                                    const SizedBox(height: 4),
                                    Text(
                                      hymn.authorOrTradition,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.lightSecondaryText,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            IconButton(
                              icon: const Icon(
                                Icons.delete_outline_rounded,
                                color: AppColors.error,
                                size: 20,
                              ),
                              onPressed: () {
                                ref
                                    .read(downloadedHymnsProvider.notifier)
                                    .toggleDownload(hymn.id);
                              },
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                );
              },
            );
          },
        ),
      ),
    );
  }
}
