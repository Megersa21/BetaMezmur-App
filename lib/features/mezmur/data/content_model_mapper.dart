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
    const base = 'lib/assets/images/categories/';

    const imagePaths = <String, String>{
      // Existing categories
      'faarfannaa-abuna-gabre-menfes-qiddus':
          '${base}st-abune-gebre-menfes-kidus.jpg',
      'faarfannaa-ayyaana-cuuphaa': '${base}timket.jpg',
      'faarfannaa-ayyaana-dhaloota-kiristoos': '${base}gena.jpg',
      'faarfannaa-ayyaana-masqalaa': '${base}meskel.jpg',
      'faarfannaa-ayyaana-tullu-taabor': '${base}debra-tabor.jpg',
      'faarfannaa-fayyisaa-addunyaa': '${base}st-medahnealem.jpg',
      'faarfannaa-kidaana-mihireet': '${base}st-mercy.jpg',
      'faarfannaa-qulqulleettii-arseemaa': '${base}st-arsema.jpg',
      'faarfannaa-qulqulletti-sillaasee': '${base}st-holly-thrinity.jpg',
      'faarfannaa-qulqulluu-amanu-eel': '${base}st-emenuel.jpg',
      'faarfannaa-qulqulluu-gabri-eel': '${base}st-gabriel.jpg',
      'faarfannaa-qulqulluu-mikaa-el': '${base}st-michael.jpg',
      'faarfannaa-qulqulluu-rufa-eel': '${base}st-rapheal.jpg',
      'faarfannaa-qulqulluu-uri-eel': '${base}st-urael.jpg',
      'farfaanna-qulqulleettii-durbee-maariyaam': '${base}st-merry.jpg',

      // Additional categories
      'faarfannaa-qulqulluu-giyoorgis': '${base}st-goerge.jpg',
      'faarfannaa-warabii': '${base}wareb.jpg',
      'faarfannaa-qulqulloota-biroo': '${base}other-saint.jpg',
      'faarfannaa-ayilefaatii': '${base}ayilafayet.jpg',
      'faarfannaa-goofta': '${base}geta.jpg',
      'faarfannaa-gaabbii': '${base}nisah.jpg',
      'faarfannaa-cidhaa': '${base}serg.jpg',
      'faarfannaa-abuna-taklahaymaanot': '${base}st-tekle-haymanot.jpg',
      'faarfannaa-hosaa-inaa': '${base}hosina.jpg',
      'faarfannaa-du-aa-ka-uumsa': '${base}tinsae.jpg',
      'faarfannaa-yeroo-hundaa': '${base}yemngizam.jpg',
      'faarfannaa-bara-haraa': '${base}adis-amet.jpg',
    };

    return imagePaths[slug];
  }
}
