import 'package:flutter/material.dart';

import '../domain/mock_hymns_data.dart';
import '../../../data/local/content_database.dart';

class ContentModelMapper {
  ContentModelMapper._();

  static const List<Color> _colors = [
    Color(0xFF9781B4),
    Color(0xFF789B8A),
    Color(0xFFC18B72),
    Color(0xFF718BAA),
    Color(0xFFB58B9D),
  ];

  static CategoryItem toCategory({
    required ContentCategory category,
    required ContentCategoryTranslation? amharic,
    required ContentCategoryTranslation? oromo,
    required int index,
  }) {
    return CategoryItem(
      id: category.id,
      amharicName: amharic?.name ?? '',
      oromoName: oromo?.name ?? '',
      amharicDescription: amharic?.description ?? '',
      oromoDescription: oromo?.description ?? '',
      icon: Icons.library_music_rounded,
      accentColor: _colors[index % _colors.length],
    );
  }

  static List<HymnItem> toHymns({
    required String categoryId,
    required List<ContentHymnTranslation> amharic,
    required List<ContentHymnTranslation> oromo,
  }) {
    final amharicById = {for (final hymn in amharic) hymn.hymnId: hymn};

    final oromoById = {for (final hymn in oromo) hymn.hymnId: hymn};

    final hymnIds = <String>[
      ...amharicById.keys,
      ...oromoById.keys.where((id) => !amharicById.containsKey(id)),
    ];

    return List.generate(hymnIds.length, (index) {
      final id = hymnIds[index];
      final am = amharicById[id];
      final om = oromoById[id];

      return HymnItem(
        id: id,
        categoryId: categoryId,
        hymnNumber: index + 1,
        amharicTitle: am?.title ?? '',
        oromoTitle: om?.title ?? '',
        amharicLyrics: am?.lyrics ?? '',
        oromoLyrics: om?.lyrics ?? '',
      );
    });
  }
}
