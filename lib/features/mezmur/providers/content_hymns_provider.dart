import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/repositories/content_repository_provider.dart';
import '../data/content_model_mapper.dart';
import '../domain/mock_hymns_data.dart';

final contentHymnsProvider = FutureProvider.family<List<HymnItem>, String>((
  ref,
  categoryId,
) async {
  final repository = ref.watch(contentRepositoryProvider);

  final amharic = await repository.getHymnsForCategory(categoryId, 'am');

  final oromo = await repository.getHymnsForCategory(categoryId, 'om');

  return ContentModelMapper.toHymns(
    categoryId: categoryId,
    amharic: amharic,
    oromo: oromo,
  );
});
