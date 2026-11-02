import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../categories/presentation/catagories_screen.dart';

class CategoryHymnsScreen extends ConsumerStatefulWidget {
  final String categoryId;

  const CategoryHymnsScreen({super.key, required this.categoryId});

  @override
  ConsumerState<CategoryHymnsScreen> createState() =>
      _CategoryHymnsScreenState();
}

class _CategoryHymnsScreenState extends ConsumerState<CategoryHymnsScreen> {
  final TextEditingController _searchController = TextEditingController();

  final List<String> _demoHymns = List.generate(
    20,
    (index) => 'Mezmur ${index + 1}',
  );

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

    final category = CategoriesScreen.categories.firstWhere(
      (item) => item.id == widget.categoryId,
      orElse: () => CategoriesScreen.categories.first,
    );

    final categoryName = isOromo ? category.oromoName : category.amharicName;

    final filteredHymns = _demoHymns
        .where(
          (title) => title.toLowerCase().contains(_searchQuery.toLowerCase()),
        )
        .toList();

    return Scaffold(
      backgroundColor: const Color(0xFFF1EFF4),
      appBar: AppBar(
        backgroundColor: const Color(0xFFF1EFF4),
        elevation: 0,
        title: Text(
          categoryName,
          style: const TextStyle(
            color: Color(0xFF30283A),
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
              child: TextField(
                controller: _searchController,
                onChanged: (value) {
                  setState(() => _searchQuery = value.trim());
                },
                decoration: InputDecoration(
                  hintText: isOromo
                      ? 'Maqaa Mezmuraa barbaadi...'
                      : 'የመዝሙር ርዕስ ይፈልጉ...',
                  prefixIcon: const Icon(
                    Icons.search,
                    color: Color(0xFF9781B4),
                  ),
                  suffixIcon: _searchQuery.isNotEmpty
                      ? IconButton(
                          onPressed: () {
                            _searchController.clear();
                            setState(() => _searchQuery = '');
                          },
                          icon: const Icon(Icons.close),
                        )
                      : null,
                  filled: true,
                  fillColor: Colors.white,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide.none,
                  ),
                ),
              ),
            ),
            Expanded(
              child: filteredHymns.isEmpty
                  ? Center(
                      child: Text(
                        isOromo ? 'Mezmurri hin argamne' : 'መዝሙር አልተገኘም',
                        style: const TextStyle(
                          color: Color(0xFF746B7D),
                          fontSize: 16,
                        ),
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
                      itemCount: filteredHymns.length,
                      separatorBuilder: (_, __) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        return _buildHymnCard(title: filteredHymns[index]);
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHymnCard({required String title}) {
    return Container(
      height: 68,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(15),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.menu_book_rounded,
            color: Color(0xFF9781B4),
            size: 24,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              title,
              style: const TextStyle(
                color: Color(0xFF30283A),
                fontSize: 16,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: Color(0xFF9781B4)),
        ],
      ),
    );
  }
}
