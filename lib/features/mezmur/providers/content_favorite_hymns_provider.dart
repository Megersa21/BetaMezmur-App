import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/repositories/content_repository_provider.dart';
import '../data/content_model_mapper.dart';
import '../domain/mock_hymns_data.dart';
import '../../favorites/data/favorites_provider.dart';

final contentFavoriteHymnsProvider = FutureProvider<List<HymnItem>>((
  ref,
) async {
  final favoriteIds = ref.watch(favoriteHymnsProvider);

  if (favoriteIds.isEmpty) {
    return [];
  }

  final repository = ref.watch(contentRepositoryProvider);

  final amharic = await repository.getAllHymnTranslations('am');
  final oromo = await repository.getAllHymnTranslations('om');

  final allHymns = ContentModelMapper.toHymns(
    categoryId: '',
    amharic: amharic,
    oromo: oromo,
  );

  return allHymns.where((hymn) => favoriteIds.contains(hymn.id)).toList();
});
