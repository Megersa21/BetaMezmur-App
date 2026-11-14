import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../mezmur/domain/mock_hymns_data.dart';
import '../data/favorites_provider.dart';

class FavoritesScreen extends ConsumerWidget {
  const FavoritesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final favoriteIds = ref.watch(favoriteHymnsProvider);

    final favoriteHymns = MockHymnsData.hymns
        .where((hymn) => favoriteIds.contains(hymn.id))
        .toList();

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        backgroundColor: AppColors.lightBackground,
        elevation: 0,
        centerTitle: false,
        title: Text(
          isOromo ? 'Faarfannaawwan Jaallataman' : 'የተወደዱ መዝሙሮች',
          style: const TextStyle(
            color: AppColors.lightText,
            fontSize: 20,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 8),
            child: Row(
              children: [
                Text(
                  isOromo
                      ? '${favoriteHymns.length} Faarfannaa'
                      : '${favoriteHymns.length} መዝሙሮች',
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: favoriteHymns.isEmpty
                ? _buildEmptyState(isOromo)
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
                    itemCount: favoriteHymns.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final hymn = favoriteHymns[index];
                      final title = isOromo
                          ? hymn.oromoTitle
                          : hymn.amharicTitle;

                      return _buildHymnCard(
                        context: context,
                        ref: ref,
                        hymn: hymn,
                        title: title,
                        isOromo: isOromo,
                      );
                    },
                  ),
          ),
        ],
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 2),
    );
  }

  Widget _buildEmptyState(bool isOromo) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 85,
              height: 85,
              decoration: const BoxDecoration(
                color: AppColors.primaryLight,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.favorite_border_rounded,
                size: 42,
                color: AppColors.primary,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              isOromo
                  ? 'Faarfannaan jaallatte amma hin jiru'
                  : 'ገና የተወደደ መዝሙር የለም',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: AppColors.lightText,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              isOromo
                  ? 'Faarfannaa keessatti garaa tuquun asitti kuusi'
                  : 'በመዝሙር ገጽ ላይ የልብ ምልክቱን በመጫን እዚህ ማስቀመጥ ይችላሉ',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 13,
                height: 1.5,
                color: AppColors.lightSecondaryText,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHymnCard({
    required BuildContext context,
    required WidgetRef ref,
    required HymnItem hymn,
    required String title,
    required bool isOromo,
  }) {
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
          onTap: () {
            context.push('/hymn/${hymn.id}');
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: const BoxDecoration(
                    color: AppColors.primaryLight,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Text(
                      '${hymn.hymnNumber}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryDark,
                      ),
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
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: AppColors.lightText,
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          height: 1.35,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        hymn.authorOrTradition,
                        style: const TextStyle(
                          color: AppColors.lightSecondaryText,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: isOromo
                      ? 'Jaallataman keessaa haqi'
                      : 'ከተወደዱት አስወግድ',
                  onPressed: () async {
                    await ref
                        .read(favoriteHymnsProvider.notifier)
                        .toggleFavorite(hymn.id);
                  },
                  icon: const Icon(Icons.favorite_rounded, color: Colors.red),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
