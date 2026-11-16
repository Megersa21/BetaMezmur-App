import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../mezmur/domain/mock_hymns_data.dart';
import '../data/favorites_provider.dart';

class FavoritesScreen extends ConsumerWidget {
  const FavoritesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final colors = Theme.of(context).colorScheme;
    final favoriteIds = ref.watch(favoriteHymnsProvider);

    final favoriteHymns = MockHymnsData.hymns
        .where((hymn) => favoriteIds.contains(hymn.id))
        .toList();

    return Scaffold(
      backgroundColor: colors.surface,
      appBar: AppBar(
        backgroundColor: colors.surface,
        foregroundColor: colors.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 1,
        centerTitle: true,
        shape: RoundedRectangleBorder(
          borderRadius: const BorderRadius.vertical(
            bottom: Radius.circular(24),
          ),
          side: BorderSide(
            color: colors.outline.withValues(alpha: 0.35),
            width: 0.5,
          ),
        ),
        title: Text(
          isOromo ? 'Faarfannaawwan Jaallataman' : 'የተወደዱ መዝሙሮች',
          style: TextStyle(
            color: colors.onSurface,
            fontSize: 20,
            fontWeight: FontWeight.bold,
            letterSpacing: -0.2,
          ),
        ),
      ),
      body: favoriteHymns.isEmpty
          ? _buildEmptyState(isOromo, colors)
          : ListView.separated(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
              itemCount: favoriteHymns.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final hymn = favoriteHymns[index];
                final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;

                return _buildHymnCard(
                  context: context,
                  ref: ref,
                  hymn: hymn,
                  title: title,
                  isOromo: isOromo,
                );
              },
            ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 2),
    );
  }

  Widget _buildEmptyState(bool isOromo, ColorScheme colors) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 90,
              height: 90,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.favorite_border_rounded,
                size: 44,
                color: colors.primary,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              isOromo ? 'Faarfannaan jaallatte hin jiru' : 'ምንም የተወደደ መዝሙር የለም',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: colors.onSurface,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              isOromo
                  ? 'Faarfannaa jaallatte gara asitti dabali.'
                  : 'የወደድካቸውን መዝሙሮች እዚህ ማከል ትችላለህ።',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 13,
                height: 1.5,
                color: colors.onSurfaceVariant,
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
    final colors = Theme.of(context).colorScheme;

    return Container(
      decoration: BoxDecoration(
        color: colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: colors.outline.withValues(alpha: 0.25),
          width: 0.8,
        ),
        boxShadow: [
          BoxShadow(
            color: colors.shadow.withValues(alpha: 0.04),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () {
            context.push('/hymn/${hymn.id}', extra: true);
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: colors.primaryContainer,
                    shape: BoxShape.circle,
                  ),
                  child: Center(
                    child: Text(
                      '${hymn.hymnNumber}',
                      style: TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.bold,
                        color: colors.primary,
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
                        style: TextStyle(
                          color: colors.onSurface,
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          height: 1.35,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        hymn.authorOrTradition,
                        style: TextStyle(
                          color: colors.onSurfaceVariant,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: isOromo
                      ? 'Jaallataman keessaa haqi'
                      : 'ከተወደዱት ውስጥ አስወግድ',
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
