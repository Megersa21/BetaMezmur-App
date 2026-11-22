import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../providers/content_categories_provider.dart';
import '../../mezmur/providers/content_hymns_provider.dart';
import '../../mezmur/domain/content_models.dart';

class CategoriesScreen extends ConsumerStatefulWidget {
  const CategoriesScreen({super.key});

  @override
  ConsumerState<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends ConsumerState<CategoriesScreen> {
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

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final languageCode = isOromo ? 'om' : 'am';

    final theme = Theme.of(context);
    final colors = theme.colorScheme;

    final categoriesAsync = ref.watch(contentCategoriesProvider);
    final countsAsync = ref.watch(contentCategoryCountsProvider(languageCode));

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
        leading: IconButton(
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/home');
            }
          },
          icon: Icon(
            Icons.arrow_back_ios_new_rounded,
            color: colors.onSurface,
            size: 20,
          ),
          tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
        ),
        title: Text(
          isOromo ? 'Ramaddiiwwan' : 'ምድቦች',
          style: TextStyle(
            color: colors.onSurface,
            fontSize: 20,
            fontWeight: FontWeight.bold,
            letterSpacing: -0.2,
          ),
        ),
        actions: [
          IconButton(
            onPressed: _toggleSearch,
            tooltip: _isSearching
                ? (isOromo ? 'Cufi' : 'ዝጋ')
                : (isOromo ? 'Barbaadi' : 'ፈልግ'),
            icon: Icon(
              _isSearching ? Icons.close_rounded : Icons.search_rounded,
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 1),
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
                    ),
                  ),
                ),
              ),
            Expanded(
              child: categoriesAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, stackTrace) => _buildMessage(
                  icon: Icons.error_outline_rounded,
                  title: isOromo ? 'Dogoggorri uumame' : 'ስህተት ተፈጥሯል',
                  description: isOromo
                      ? 'Ramaddiiwwan fe’uun hin danda’amne.'
                      : 'ምድቦችን መጫን አልተቻለም።',
                  colors: colors,
                  action: () => ref.invalidate(contentCategoriesProvider),
                  actionLabel: isOromo ? 'Irra deebi’i' : 'እንደገና ሞክር',
                ),
                data: (categories) {
                  if (categories.isEmpty) {
                    return _buildMessage(
                      icon: Icons.library_music_outlined,
                      title: isOromo ? 'Ramaddii hin jiru' : 'ምንም ምድብ የለም',
                      description: isOromo
                          ? 'Ammaaf ramaddiin hin jiru.'
                          : 'በአሁኑ ጊዜ ምንም ምድብ የለም።',
                      colors: colors,
                    );
                  }

                  if (_searchQuery.trim().isNotEmpty) {
                    return _buildSearchResults(
                      context: context,
                      categories: categories,
                      languageCode: languageCode,
                      isOromo: isOromo,
                      colors: colors,
                    );
                  }

                  return countsAsync.when(
                    loading: () =>
                        const Center(child: CircularProgressIndicator()),
                    error: (error, stackTrace) => _buildMessage(
                      icon: Icons.error_outline_rounded,
                      title: isOromo ? 'Dogoggorri uumame' : 'ስህተት ተፈጥሯል',
                      description: isOromo
                          ? 'Lakkoofsa faarfannaa argachuun hin danda’amne.'
                          : 'የመዝሙር ብዛትን ማግኘት አልተቻለም።',
                      colors: colors,
                      action: () => ref.invalidate(
                        contentCategoryCountsProvider(languageCode),
                      ),
                      actionLabel: isOromo ? 'Irra deebi’i' : 'እንደገና ሞክር',
                    ),
                    data: (counts) => _buildCategoriesList(
                      context: context,
                      categories: categories,
                      counts: counts,
                      isOromo: isOromo,
                      colors: colors,
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCategoriesList({
    required BuildContext context,
    required List<CategoryItem> categories,
    required Map<String, int> counts,
    required bool isOromo,
    required ColorScheme colors,
  }) {
    return ListView.separated(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
      itemCount: categories.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final category = categories[index];
        final name = isOromo ? category.oromoName : category.amharicName;
        final desc = isOromo
            ? category.oromoDescription
            : category.amharicDescription;
        final hymnCount = counts[category.id] ?? 0;

        return Material(
          color: colors.surface,
          borderRadius: BorderRadius.circular(22),
          child: InkWell(
            borderRadius: BorderRadius.circular(22),
            onTap: () => context.push('/categories/${category.id}'),
            child: Container(
              constraints: const BoxConstraints(minHeight: 116),
              padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: colors.outline.withValues(alpha: 0.16),
                  width: 0.8,
                ),
                boxShadow: [
                  BoxShadow(
                    color: colors.shadow.withValues(alpha: 0.045),
                    blurRadius: 16,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: Row(
                children: [
                  // Category image
                  Container(
                    width: 88,
                    height: 88,
                    decoration: BoxDecoration(
                      color: category.accentColor.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(19),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: category.imagePath != null
                        ? Image.asset(
                            category.imagePath!,
                            width: 88,
                            height: 88,
                            fit: BoxFit.cover,
                            alignment: Alignment.topCenter,
                            errorBuilder: (context, error, stackTrace) {
                              return Icon(
                                category.icon,
                                color: category.accentColor,
                                size: 36,
                              );
                            },
                          )
                        : Icon(
                            category.icon,
                            color: category.accentColor,
                            size: 36,
                          ),
                  ),

                  const SizedBox(width: 15),

                  // Category information
                  Expanded(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          name,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            height: 1.4,
                            color: colors.onSurface,
                          ),
                        ),

                        const SizedBox(height: 5),

                        Text(
                          desc,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 11.5,
                            height: 1.4,
                            color: colors.onSurfaceVariant,
                          ),
                        ),

                        const SizedBox(height: 9),

                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 5,
                          ),
                          decoration: BoxDecoration(
                            color: colors.primary.withValues(alpha: 0.09),
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Text(
                            isOromo
                                ? '$hymnCount Faarfannaa'
                                : '$hymnCount መዝሙራት',
                            style: TextStyle(
                              fontSize: 10.5,
                              fontWeight: FontWeight.w700,
                              color: colors.primary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(width: 8),

                  Icon(
                    Icons.arrow_forward_ios_rounded,
                    size: 15,
                    color: colors.onSurfaceVariant.withValues(alpha: 0.65),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildSearchResults({
    required BuildContext context,
    required List<CategoryItem> categories,
    required String languageCode,
    required bool isOromo,
    required ColorScheme colors,
  }) {
    final query = _searchQuery.trim().toLowerCase();

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
      children: [
        for (final category in categories)
          Consumer(
            builder: (context, ref, child) {
              final hymnsAsync = ref.watch(contentHymnsProvider(category.id));

              return hymnsAsync.when(
                loading: () => const SizedBox.shrink(),
                error: (_, _) => const SizedBox.shrink(),
                data: (hymns) {
                  final results = hymns.where((hymn) {
                    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
                    final lyrics = isOromo
                        ? hymn.oromoLyrics
                        : hymn.amharicLyrics;

                    return title.toLowerCase().contains(query) ||
                        lyrics.toLowerCase().contains(query);
                  }).toList();

                  return Column(
                    children: [
                      for (final hymn in results)
                        _buildHymnSearchTile(
                          context: context,
                          hymn: hymn,
                          category: category,
                          isOromo: isOromo,
                          colors: colors,
                        ),
                    ],
                  );
                },
              );
            },
          ),
      ],
    );
  }

  Widget _buildHymnSearchTile({
    required BuildContext context,
    required HymnItem hymn,
    required CategoryItem category,
    required bool isOromo,
    required ColorScheme colors,
  }) {
    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
    final categoryName = isOromo ? category.oromoName : category.amharicName;

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: colors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(18),
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => context.push('/hymn/${hymn.id}'),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: colors.outline.withValues(alpha: 0.25),
                width: 0.8,
              ),
            ),
            child: Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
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
                      const SizedBox(height: 5),
                      Text(
                        categoryName,
                        style: TextStyle(
                          color: colors.onSurfaceVariant,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 15,
                  color: colors.onSurfaceVariant,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildMessage({
    required IconData icon,
    required String title,
    required String description,
    required ColorScheme colors,
    VoidCallback? action,
    String? actionLabel,
  }) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 64, color: colors.primary),
            const SizedBox(height: 16),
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
              style: TextStyle(color: colors.onSurfaceVariant, fontSize: 13),
            ),
            if (action != null) ...[
              const SizedBox(height: 16),
              TextButton(onPressed: action, child: Text(actionLabel ?? '')),
            ],
          ],
        ),
      ),
    );
  }
}
