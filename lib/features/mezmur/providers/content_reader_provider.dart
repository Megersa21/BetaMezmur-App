import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../data/repositories/content_repository_provider.dart';
import '../../categories/providers/content_categories_provider.dart';
import '../data/content_model_mapper.dart';
import '../domain/mock_hymns_data.dart';
import 'content_hymns_provider.dart';

class ReaderHymnData {
  final HymnItem hymn;
  final CategoryItem? category;
  final List<HymnItem> categoryHymns;

  const ReaderHymnData({
    required this.hymn,
    required this.category,
    required this.categoryHymns,
  });
}

final contentReaderProvider = FutureProvider.family<ReaderHymnData, String>((
  ref,
  hymnId,
) async {
  final repository = ref.watch(contentRepositoryProvider);

  final translations = await repository.getHymnTranslations(hymnId);

  if (translations.isEmpty) {
    throw Exception('Hymn not found');
  }

  final amharic = translations
      .where((item) => item.languageCode == 'am')
      .toList();

  final oromo = translations
      .where((item) => item.languageCode == 'om')
      .toList();

  final relationships = await repository.getCategoriesForHymn(hymnId);

  final categories = await ref.watch(contentCategoriesProvider.future);

  CategoryItem? category;
  List<HymnItem> categoryHymns = [];

  if (relationships.isNotEmpty) {
    final categoryId = relationships.first.categoryId;

    for (final item in categories) {
      if (item.id == categoryId) {
        category = item;
        break;
      }
    }

    categoryHymns = await ref.watch(contentHymnsProvider(categoryId).future);
  }

  final mappedHymns = ContentModelMapper.toHymns(
    categoryId: category?.id ?? '',
    amharic: amharic,
    oromo: oromo,
  );

  final hymn = mappedHymns.firstWhere(
    (item) => item.id == hymnId,
    orElse: () => HymnItem(
      id: hymnId,
      categoryId: category?.id ?? '',
      hymnNumber: 1,
      amharicTitle: amharic.firstOrNull?.title ?? '',
      oromoTitle: oromo.firstOrNull?.title ?? '',
      amharicLyrics: amharic.firstOrNull?.lyrics ?? '',
      oromoLyrics: oromo.firstOrNull?.lyrics ?? '',
    ),
  );

  if (!categoryHymns.any((item) => item.id == hymnId)) {
    categoryHymns = [...categoryHymns, hymn];
  }

  return ReaderHymnData(
    hymn: hymn,
    category: category,
    categoryHymns: categoryHymns,
  );
});
