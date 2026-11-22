import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/repositories/content_repository_provider.dart';
import '../data/content_model_mapper.dart';
import '../domain/content_models.dart';

final contentAllHymnsProvider = FutureProvider<List<HymnItem>>((ref) async {
  final repository = ref.watch(contentRepositoryProvider);

  final amharic = await repository.getAllHymnTranslations('am');
  final oromo = await repository.getAllHymnTranslations('om');

  return ContentModelMapper.toHymns(
    categoryId: '',
    amharic: amharic,
    oromo: oromo,
  );
});
