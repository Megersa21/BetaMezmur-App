import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../categories/providers/content_categories_provider.dart';
import '../providers/content_hymns_provider.dart';
import '../domain/content_models.dart';

class CategoryHymnsScreen extends ConsumerStatefulWidget {
  final String categoryId;

  const CategoryHymnsScreen({super.key, required this.categoryId});

  @override
  ConsumerState<CategoryHymnsScreen> createState() =>
      _CategoryHymnsScreenState();
}

class _CategoryHymnsScreenState extends ConsumerState<CategoryHymnsScreen> {
  final TextEditingController _searchController = TextEditingController();

  String _searchQuery = '';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  List<HymnItem> _filterHymns(
    List<HymnItem> hymns,
    String query,
    bool isOromo,
  ) {
    final normalizedQuery = query.trim().toLowerCase();

    // Show only hymns that have content in the selected language.
    final availableHymns = hymns.where((hymn) {
      final title = isOromo ? hymn.oromoTitle.trim() : hymn.amharicTitle.trim();

      final lyrics = isOromo
          ? hymn.oromoLyrics.trim()
          : hymn.amharicLyrics.trim();

      return title.isNotEmpty && lyrics.isNotEmpty;
    }).toList();

    if (normalizedQuery.isEmpty) {
      return availableHymns;
    }

    return availableHymns.where((hymn) {
      final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
      final lyrics = isOromo ? hymn.oromoLyrics : hymn.amharicLyrics;

      return title.toLowerCase().contains(normalizedQuery) ||
          lyrics.toLowerCase().contains(normalizedQuery);
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    final categoriesAsync = ref.watch(contentCategoriesProvider);
    final hymnsAsync = ref.watch(contentHymnsProvider(widget.categoryId));

    final category = categoriesAsync.when(
      data: (categories) {
        for (final item in categories) {
          if (item.id == widget.categoryId) {
            return item;
          }
        }
        return null;
      },
      loading: () => null,
      error: (_, _) => null,
    );

    final categoryName = category == null
        ? (isOromo ? 'Faarfannaa' : 'መዝሙራት')
        : (isOromo ? category.oromoName : category.amharicName);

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
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
          onPressed: () => context.pop(),
          tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
        ),
        title: Text(
          categoryName,
          style: TextStyle(
            color: colors.onSurface,
            fontSize: 20,
            fontWeight: FontWeight.bold,
            letterSpacing: -0.2,
          ),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 14),
              child: TextField(
                controller: _searchController,
                onChanged: (value) {
                  setState(() {
                    _searchQuery = value;
                  });
                },
                style: TextStyle(color: colors.onSurface, fontSize: 15),
                cursorColor: colors.primary,
                decoration: InputDecoration(
                  hintText: isOromo
                      ? 'Maqaa Mezmuraa ykn jechoota barbaadi...'
                      : 'የመዝሙር ርዕስ ወይም ቃላት ይፈልጉ...',
                  hintStyle: TextStyle(
                    color: colors.onSurfaceVariant,
                    fontSize: 14,
                  ),
                  prefixIcon: Icon(Icons.search_rounded, color: colors.primary),
                  suffixIcon: _searchQuery.isNotEmpty
                      ? IconButton(
                          tooltip: isOromo ? 'Haqi' : 'አጽዳ',
                          icon: Icon(
                            Icons.close_rounded,
                            size: 20,
                            color: colors.onSurfaceVariant,
                          ),
                          onPressed: () {
                            _searchController.clear();
                            setState(() {
                              _searchQuery = '';
                            });
                          },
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
              child: hymnsAsync.when(
                loading: () => const Center(child: CircularProgressIndicator()),
                error: (error, stackTrace) => _buildMessage(
                  icon: Icons.error_outline_rounded,
                  title: isOromo ? 'Dogoggorri uumame' : 'ስህተት ተፈጥሯል',
                  description: isOromo
                      ? 'Faarfannaa fe’uun hin danda’amne.'
                      : 'መዝሙሮችን መጫን አልተቻለም።',
                  colors: colors,
                  action: () =>
                      ref.invalidate(contentHymnsProvider(widget.categoryId)),
                  actionLabel: isOromo ? 'Irra deebi’i' : 'እንደገና ሞክር',
                ),
                data: (allHymns) {
                  final filteredHymns = _filterHymns(
                    allHymns,
                    _searchQuery,
                    isOromo,
                  );

                  return Column(
                    children: [
                      Padding(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 22,
                          vertical: 4,
                        ),
                        child: Row(
                          children: [
                            Text(
                              isOromo
                                  ? '${filteredHymns.length} Faarfannaawwan argaman'
                                  : '${filteredHymns.length} መዝሙራት ተገኝተዋል',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 6),
                      Expanded(
                        child: filteredHymns.isEmpty
                            ? _buildEmptyState(isOromo, colors)
                            : ListView.separated(
                                physics: const AlwaysScrollableScrollPhysics(),
                                padding: const EdgeInsets.fromLTRB(
                                  20,
                                  4,
                                  20,
                                  24,
                                ),
                                itemCount: filteredHymns.length,
                                separatorBuilder: (_, _) =>
                                    const SizedBox(height: 12),
                                itemBuilder: (context, index) {
                                  final hymn = filteredHymns[index];

                                  final title = isOromo
                                      ? hymn.oromoTitle
                                      : hymn.amharicTitle;

                                  return _buildHymnCard(
                                    context: context,
                                    hymn: hymn,
                                    title: title,
                                    colors: colors,
                                    index: index,
                                  );
                                },
                              ),
                      ),
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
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
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.search_off_rounded,
                size: 40,
                color: colors.primary,
              ),
            ),
            const SizedBox(height: 18),
            Text(
              isOromo ? 'Mezmurri hin argamne' : 'ምንም መዝሙር አልተገኘም',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.bold,
                color: colors.onSurface,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              isOromo
                  ? 'Jecha biraatiin barbaaduuf yaalaa'
                  : 'እባክዎ በሌላ ቃል ወይም ፊደል ይፈልጉ',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14, color: colors.onSurfaceVariant),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHymnCard({
    required BuildContext context,
    required HymnItem hymn,
    required String title,
    required ColorScheme colors,
    required int index,
  }) {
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
            context.push('/hymn/${hymn.id}');
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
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
                const SizedBox(width: 8),
                Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 15,
                  color: colors.primary,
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
