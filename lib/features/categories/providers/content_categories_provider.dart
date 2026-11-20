import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/repositories/content_repository_provider.dart';
import '../../mezmur/domain/mock_hymns_data.dart';
import '../../mezmur/data/content_model_mapper.dart';

final contentCategoriesProvider = FutureProvider<List<CategoryItem>>((
  ref,
) async {
  final repository = ref.watch(contentRepositoryProvider);

  final categories = await repository.getActiveCategories();

  final result = <CategoryItem>[];

  for (var i = 0; i < categories.length; i++) {
    final category = categories[i];

    final amharic = await repository.getCategoryTranslation(category.id, 'am');

    final oromo = await repository.getCategoryTranslation(category.id, 'om');

    result.add(
      ContentModelMapper.toCategory(
        category: category,
        amharic: amharic,
        oromo: oromo,
        index: i,
      ),
    );
  }

  return result;
});
final contentCategoryCountsProvider =
    FutureProvider.family<Map<String, int>, String>((ref, languageCode) async {
      final repository = ref.watch(contentRepositoryProvider);

      final categories = await repository.getActiveCategories();

      final results = await Future.wait(
        categories.map((category) async {
          final hymns = await repository.getHymnsForCategory(
            category.id,
            languageCode,
          );

          return MapEntry(category.id, hymns.length);
        }),
      );

      return Map.fromEntries(results);
    });
