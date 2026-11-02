import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';

class CategoriesScreen extends ConsumerWidget {
  const CategoriesScreen({super.key});

  static const Color backgroundColor = Color(0xFFF1EFF4);
  static const Color purpleColor = Color(0xFF9781B4);

  static const List<Category> categories = [
    Category(
      imagePath: 'assets/images/categories/st_gabriel.jpg',
      oromoName: "Qulqulluu Gabri'eel",
      amharicName: 'ቅዱስ ገብርኤል',
    ),
    Category(
      imagePath: 'assets/images/categories/st_mary.jpg',
      oromoName: 'Qulqulleettii Maariyaam',
      amharicName: 'ቅድስት ማርያም',
    ),
    Category(
      imagePath: 'assets/images/categories/st_michael.jpg',
      oromoName: "Qulqulluu Mikaa'el",
      amharicName: 'ቅዱስ ሚካኤል',
    ),
    Category(
      imagePath: 'assets/images/categories/all_saints.jpg',
      oromoName: 'Qulqulloota Hunda',
      amharicName: 'ሁሉም ቅዱሳን',
    ),
    Category(
      imagePath: 'assets/images/categories/the_lord.jpg',
      oromoName: 'Gooftaa',
      amharicName: 'ጌታ',
    ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    return Scaffold(
      backgroundColor: backgroundColor,
      appBar: AppBar(
        backgroundColor: backgroundColor,
        elevation: 0,
        title: Text(
          isOromo ? 'Ramaddiiwwan' : 'ምድቦች',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            color: Color(0xFF30283A),
          ),
        ),
      ),
      body: SafeArea(
        child: ListView.separated(
          padding: const EdgeInsets.all(20),
          itemCount: categories.length,
          separatorBuilder: (context, index) => const SizedBox(height: 16),
          itemBuilder: (context, index) {
            final category = categories[index];

            return _buildCategoryCard(
              category: category,
              name: isOromo ? category.oromoName : category.amharicName,
            );
          },
        ),
      ),
    );
  }

  Widget _buildCategoryCard({
    required Category category,
    required String name,
  }) {
    return Container(
      height: 104,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(13),
            child: Image.asset(
              category.imagePath,
              width: 82,
              height: 82,
              fit: BoxFit.cover,
              errorBuilder: (context, error, stackTrace) {
                return Container(
                  width: 82,
                  height: 82,
                  color: const Color(0xFFE8E0EF),
                  child: const Icon(
                    Icons.image_outlined,
                    color: purpleColor,
                    size: 34,
                  ),
                );
              },
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              name,
              style: const TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w600,
                color: Color(0xFF30283A),
              ),
            ),
          ),
          const Icon(Icons.chevron_right_rounded, color: purpleColor, size: 28),
        ],
      ),
    );
  }
}

class Category {
  final String imagePath;
  final String oromoName;
  final String amharicName;

  const Category({
    required this.imagePath,
    required this.oromoName,
    required this.amharicName,
  });
}
