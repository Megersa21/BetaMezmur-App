import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../domain/mock_hymns_data.dart';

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

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final category = MockHymnsData.getCategory(widget.categoryId);

    final categoryName = category != null
        ? (isOromo ? category.oromoName : category.amharicName)
        : (isOromo ? 'Faarfannaa' : 'መዝሙራት');

    final allHymns = MockHymnsData.getHymnsForCategory(widget.categoryId);

    final filteredHymns = allHymns.where((hymn) {
      if (_searchQuery.isEmpty) return true;

      final q = _searchQuery.toLowerCase();

      final title = (isOromo ? hymn.oromoTitle : hymn.amharicTitle)
          .toLowerCase();

      final lyrics = (isOromo ? hymn.oromoLyrics : hymn.amharicLyrics)
          .toLowerCase();

      return title.contains(q) || lyrics.contains(q);
    }).toList();

    return Scaffold(
      backgroundColor: AppColors.lightBackground,

      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: AppColors.lightText,
        surfaceTintColor: Colors.transparent,
        elevation: 2,
        scrolledUnderElevation: 2,
        centerTitle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
        ),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
          onPressed: () => context.pop(),
          tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
        ),
        title: Text(
          categoryName,
          style: const TextStyle(
            color: AppColors.lightText,
            fontSize: 20,
            fontWeight: FontWeight.bold,
            letterSpacing: -0.2,
          ),
        ),
      ),

      body: SafeArea(
        child: Column(
          children: [
            // Search Bar
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 14),
              child: TextField(
                controller: _searchController,

                onChanged: (value) {
                  setState(() {
                    _searchQuery = value.trim();
                  });
                },

                // Fix: Make typed search text visible.
                style: const TextStyle(
                  color: AppColors.lightText,
                  fontSize: 15,
                ),

                cursorColor: AppColors.primary,

                decoration: InputDecoration(
                  hintText: isOromo
                      ? 'Maqaa Mezmuraa ykn jechoota barbaadi...'
                      : 'የመዝሙር ርዕስ ወይም ቃላት ይፈልጉ...',

                  hintStyle: const TextStyle(
                    color: AppColors.lightSecondaryText,
                    fontSize: 14,
                  ),

                  prefixIcon: const Icon(
                    Icons.search_rounded,
                    color: AppColors.primary,
                  ),

                  suffixIcon: _searchQuery.isNotEmpty
                      ? IconButton(
                          icon: const Icon(
                            Icons.close_rounded,
                            size: 20,
                            color: AppColors.lightSecondaryText,
                          ),
                          onPressed: () {
                            _searchController.clear();

                            setState(() {
                              _searchQuery = '';
                            });
                          },
                        )
                      : null,
                ),
              ),
            ),

            // Hymns Count / Status Indicator
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 4),
              child: Row(
                children: [
                  Text(
                    isOromo
                        ? '${filteredHymns.length} Faarfannaawwan argaman'
                        : '${filteredHymns.length} መዝሙራት ተገኝተዋል',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppColors.lightSecondaryText,
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 6),

            // Hymn List or Empty State
            Expanded(
              child: filteredHymns.isEmpty
                  ? _buildEmptyState(isOromo)
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                      itemCount: filteredHymns.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        final hymn = filteredHymns[index];

                        final title = isOromo
                            ? hymn.oromoTitle
                            : hymn.amharicTitle;

                        return _buildHymnCard(
                          context: context,
                          hymn: hymn,
                          title: title,
                          isOromo: isOromo,
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  // Empty Search Result
  Widget _buildEmptyState(bool isOromo) {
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
                Icons.search_off_rounded,
                size: 40,
                color: AppColors.primary,
              ),
            ),

            const SizedBox(height: 18),

            Text(
              isOromo ? 'Mezmurri hin argamne' : 'ምንም መዝሙር አልተገኘም',
              style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.bold,
                color: AppColors.lightText,
              ),
            ),

            const SizedBox(height: 8),

            Text(
              isOromo
                  ? 'Jecha biraatiin barbaaduuf yaalaa'
                  : 'እባክዎ በሌላ ቃል ወይም ፊደል ይፈልጉ',
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 14,
                color: AppColors.lightSecondaryText,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Hymn Card
  Widget _buildHymnCard({
    required BuildContext context,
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
                // Hymn Number Indicator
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

                // Hymn Title and Author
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

                const SizedBox(width: 8),

                const Icon(
                  Icons.arrow_forward_ios_rounded,
                  size: 15,
                  color: AppColors.primary,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
