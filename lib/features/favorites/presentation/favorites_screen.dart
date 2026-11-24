import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../mezmur/domain/content_models.dart';
import '../../mezmur/providers/content_favorite_hymns_provider.dart';
import '../data/favorites_provider.dart';

class FavoritesScreen extends ConsumerStatefulWidget {
  const FavoritesScreen({super.key});

  @override
  ConsumerState<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends ConsumerState<FavoritesScreen> {
  final TextEditingController _searchController = TextEditingController();
  bool _isSearching = false;
  String _searchQuery = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _toggleSearch() {
    setState(() {
      if (_isSearching) {
        _isSearching = false;
        _searchQuery = '';
        _searchController.clear();
      } else {
        _isSearching = true;
      }
    });
  }

  bool _matchesSearch(HymnItem hymn, String query) {
    final normalizedQuery = query.trim().toLowerCase();

    if (normalizedQuery.isEmpty) return true;

    return hymn.amharicTitle.toLowerCase().contains(normalizedQuery) ||
        hymn.oromoTitle.toLowerCase().contains(normalizedQuery) ||
        hymn.amharicLyrics.toLowerCase().contains(normalizedQuery) ||
        hymn.oromoLyrics.toLowerCase().contains(normalizedQuery);
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final colors = Theme.of(context).colorScheme;
    final favoriteHymnsAsync = ref.watch(contentFavoriteHymnsProvider);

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
        actions: [
          IconButton(
            tooltip: _isSearching
                ? (isOromo ? 'Cufi' : 'ዝጋ')
                : (isOromo ? 'Barbaadi' : 'ፈልግ'),
            onPressed: _toggleSearch,
            icon: Icon(
              _isSearching ? Icons.close_rounded : Icons.search_rounded,
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: SafeArea(
        child: Column(
          children: [
            if (_isSearching)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: TextField(
                  controller: _searchController,
                  autofocus: true,
                  onChanged: (value) {
                    setState(() {
                      _searchQuery = value;
                    });
                  },
                  decoration: InputDecoration(
                    hintText: isOromo
                        ? 'Faarfannaa barbaadi...'
                        : 'መዝሙር ፈልግ...',
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: _searchQuery.isNotEmpty
                        ? IconButton(
                            tooltip: isOromo ? 'Haqi' : 'አጽዳ',
                            onPressed: () {
                              _searchController.clear();
                              setState(() {
                                _searchQuery = '';
                              });
                            },
                            icon: const Icon(Icons.clear_rounded),
                          )
                        : null,
                    filled: true,
                    fillColor: colors.surfaceContainerLow,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(
                        color: colors.outline.withValues(alpha: 0.3),
                      ),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(
                        color: colors.outline.withValues(alpha: 0.3),
                      ),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(16),
                      borderSide: BorderSide(color: colors.primary, width: 1.5),
                    ),
                  ),
                ),
              ),
            Expanded(
              child: favoriteHymnsAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, stackTrace) => Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      isOromo
                          ? 'Faarfannaawwan fe’uu hin dandeenye. Irra deebi’ii yaali.'
                          : 'መዝሙሮችን መጫን አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: colors.error, fontSize: 14),
                    ),
                  ),
                ),
                data: (favoriteHymns) {
                  final availableHymns = favoriteHymns.where((hymn) {
                    final title = isOromo
                        ? hymn.oromoTitle.trim()
                        : hymn.amharicTitle.trim();

                    final lyrics = isOromo
                        ? hymn.oromoLyrics.trim()
                        : hymn.amharicLyrics.trim();

                    return title.isNotEmpty && lyrics.isNotEmpty;
                  }).toList();

                  final filteredHymns = availableHymns
                      .where((hymn) => _matchesSearch(hymn, _searchQuery))
                      .toList();

                  if (filteredHymns.isEmpty) {
                    return _buildEmptyState(
                      isOromo,
                      colors,
                      hasSearchQuery: _searchQuery.trim().isNotEmpty,
                    );
                  }

                  return ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                    itemCount: filteredHymns.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final hymn = filteredHymns[index];
                      final title = isOromo
                          ? hymn.oromoTitle
                          : hymn.amharicTitle;

                      return _buildHymnCard(
                        context: context,
                        ref: ref,
                        hymn: hymn,
                        title: title,
                        isOromo: isOromo,
                        index: index,
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 2),
    );
  }

  Widget _buildEmptyState(
    bool isOromo,
    ColorScheme colors, {
    required bool hasSearchQuery,
  }) {
    final title = hasSearchQuery
        ? (isOromo ? 'Bu’aan hin argamne' : 'ምንም ውጤት አልተገኘም')
        : (isOromo ? 'Faarfannaan jaallatte hin jiru' : 'ምንም የተወደደ መዝሙር የለም');

    final description = hasSearchQuery
        ? (isOromo ? 'Jechoota biraa yaali.' : 'ሌላ ቃል በመጠቀም ይፈልጉ።')
        : (isOromo
              ? 'Faarfannaa jaallatte gara asitti dabali.'
              : 'የወደድካቸውን መዝሙሮች እዚህ ማከል ትችላለህ።');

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
                hasSearchQuery
                    ? Icons.search_off_rounded
                    : Icons.favorite_border_rounded,
                size: 44,
                color: colors.primary,
              ),
            ),
            const SizedBox(height: 20),
            Text(
              title,
              textAlign: TextAlign.center,
              style: TextStyle(
                color: colors.onSurface,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              description,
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
    required int index,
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
                      '${index + 1}',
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
                      if (hymn.authorOrTradition.trim().isNotEmpty) ...[
                        const SizedBox(height: 4),
                        Text(
                          hymn.authorOrTradition,
                          style: TextStyle(
                            color: colors.onSurfaceVariant,
                            fontSize: 12,
                          ),
                        ),
                      ],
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
