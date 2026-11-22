import 'package:flutter/material.dart';

import '../domain/content_models.dart';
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
      imagePath: _categoryImagePath(category.slug),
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

  static String? _categoryImagePath(String slug) {
    const imagePaths = <String, String>{
      'faarfannaa-abuna-gabre-menfes-qiddus':
          'lib/assets/images/categories/st-abune-gebre-menfes-kidus.jpg',

      'faarfannaa-ayyaana-cuuphaa': 'lib/assets/images/categories/timket.jpg',

      'faarfannaa-ayyaana-dhaloota-kiristoos':
          'lib/assets/images/categories/gena.jpg',

      'faarfannaa-ayyaana-masqalaa': 'lib/assets/images/categories/meskel.jpg',

      'faarfannaa-ayyaana-tullu-taabor':
          'lib/assets/images/categories/debra-tabor.jpg',

      'faarfannaa-fayyisaa-addunyaa':
          'lib/assets/images/categories/st-medahnealem.jpg',

      'faarfannaa-kidaana-mihireet':
          'lib/assets/images/categories/st-mercy.jpg',

      'faarfannaa-qulqulleettii-arseemaa':
          'lib/assets/images/categories/st-arsema.jpg',

      'faarfannaa-qulqulletti-sillaasee':
          'lib/assets/images/categories/st-holly-thrinity.jpg',

      'faarfannaa-qulqulluu-amanu-eel':
          'lib/assets/images/categories/st-emenuel.jpg',

      'faarfannaa-qulqulluu-gabri-eel':
          'lib/assets/images/categories/st-gabriel.jpg',

      'faarfannaa-qulqulluu-mikaa-el':
          'lib/assets/images/categories/st-michael.jpg',

      'faarfannaa-qulqulluu-rufa-eel':
          'lib/assets/images/categories/st-rapheal.jpg',

      'faarfannaa-qulqulluu-uri-eel':
          'lib/assets/images/categories/st-urael.jpg',

      'farfaanna-qulqulleettii-durbee-maariyaam':
          'lib/assets/images/categories/st-merry.jpg',
    };

    return imagePaths[slug];
  }
}
