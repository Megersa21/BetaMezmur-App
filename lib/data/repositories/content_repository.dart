import 'package:drift/drift.dart';

import '../local/content_database.dart';
import '../remote/content_api_client.dart';

class ContentRepository {
  ContentRepository(this._database, this._apiClient);

  final ContentDatabase _database;
  final ContentApiClient _apiClient;

  Future<int> getSyncCursor() async {
    final result = await (_database.select(
      _database.contentSyncMetadataTable,
    )..where((row) => row.key.equals('cursor'))).getSingleOrNull();

    return int.tryParse(result?.value ?? '') ?? 0;
  }

  Future<void> sync() async {
    final cursor = await getSyncCursor();

    if (cursor == 0) {
      final snapshot = await _apiClient.getSnapshot();
      await _applySnapshot(snapshot);
    } else {
      final changes = await _apiClient.getChanges(cursor);
      await _applyChanges(changes);
    }
  }

  Future<void> _applySnapshot(Map<String, dynamic> data) async {
    await _database.transaction(() async {
      await _database.delete(_database.contentHymnCategories).go();
      await _database.delete(_database.contentHymnTranslations).go();
      await _database.delete(_database.contentHymns).go();
      await _database.delete(_database.contentCategoryTranslations).go();
      await _database.delete(_database.contentCategories).go();
      await _database.delete(_database.contentLanguages).go();

      await _saveLanguages(data['languages']);
      await _saveCategories(data['categories']);
      await _saveHymns(data['hymns']);
      await _saveRelationships(data['relationships']);

      await _saveCursor(data['cursor']);
    });
  }

  Future<void> _applyChanges(Map<String, dynamic> data) async {
    await _database.transaction(() async {
      await _saveLanguages(data['languages']);
      await _saveCategories(data['categories']);

      final deletedIds = _stringIds(data['deletedHymnIds']);

      for (final id in deletedIds) {
        await (_database.delete(
          _database.contentHymnCategories,
        )..where((row) => row.hymnId.equals(id))).go();

        await (_database.delete(
          _database.contentHymnTranslations,
        )..where((row) => row.hymnId.equals(id))).go();

        await (_database.delete(
          _database.contentHymns,
        )..where((row) => row.id.equals(id))).go();
      }

      final hymns = _maps(data['hymns']);

      final changedHymnIds = hymns
          .map((hymn) => _string(hymn['hymnId']))
          .toSet();

      for (final id in changedHymnIds) {
        await (_database.delete(
          _database.contentHymnCategories,
        )..where((row) => row.hymnId.equals(id))).go();
      }

      await _saveHymns(hymns);
      await _saveRelationships(data['relationships']);

      await _saveCursor(data['cursor']);
    });
  }

  Future<void> _saveLanguages(dynamic values) async {
    for (final item in _maps(values)) {
      await _database
          .into(_database.contentLanguages)
          .insertOnConflictUpdate(
            ContentLanguagesCompanion.insert(
              id: _string(item['id']),
              code: _string(item['code']),
              name: _string(item['name']),
              nativeName: _string(item['nativeName']),
            ),
          );
    }
  }

  Future<void> _saveCategories(dynamic values) async {
    for (final item in _maps(values)) {
      final categoryId = _string(item['id']);

      await _database
          .into(_database.contentCategories)
          .insertOnConflictUpdate(
            ContentCategoriesCompanion.insert(
              id: categoryId,
              slug: _string(item['slug']),
              isActive: Value(item['isActive'] == true),
            ),
          );

      for (final translation in _maps(item['translations'])) {
        await _database
            .into(_database.contentCategoryTranslations)
            .insertOnConflictUpdate(
              ContentCategoryTranslationsCompanion.insert(
                id: _string(translation['id']),
                categoryId: categoryId,
                languageId: _string(translation['languageId']),
                languageCode: _string(translation['languageCode']),
                name: _string(translation['name']),
                description: Value(translation['description']?.toString()),
              ),
            );
      }
    }
  }

  Future<void> _saveHymns(dynamic values) async {
    for (final item in _maps(values)) {
      final hymnId = _string(item['hymnId']);

      await _database
          .into(_database.contentHymns)
          .insertOnConflictUpdate(ContentHymnsCompanion.insert(id: hymnId));

      await _database
          .into(_database.contentHymnTranslations)
          .insertOnConflictUpdate(
            ContentHymnTranslationsCompanion.insert(
              translationId: _string(item['translationId']),
              hymnId: hymnId,
              languageId: _string(item['languageId']),
              languageCode: _string(item['languageCode']),
              revisionId: _string(item['revisionId']),
              revisionNumber: item['revisionNumber'] as int,
              title: _string(item['title']),
              lyrics: _string(item['lyrics']),
              publishedAt: Value(_date(item['publishedAt'])),
            ),
          );
    }
  }

  Future<void> _saveRelationships(dynamic values) async {
    for (final item in _maps(values)) {
      await _database
          .into(_database.contentHymnCategories)
          .insertOnConflictUpdate(
            ContentHymnCategoriesCompanion.insert(
              hymnId: _string(item['hymnId']),
              categoryId: _string(item['categoryId']),
            ),
          );
    }
  }

  Future<List<ContentCategory>> getActiveCategories() {
    return (_database.select(_database.contentCategories)
          ..where((category) => category.isActive.equals(true))
          ..orderBy([(category) => OrderingTerm.asc(category.slug)]))
        .get();
  }

  Future<ContentCategoryTranslation?> getCategoryTranslation(
    String categoryId,
    String languageCode,
  ) {
    return (_database.select(_database.contentCategoryTranslations)..where(
          (translation) =>
              translation.categoryId.equals(categoryId) &
              translation.languageCode.equals(languageCode),
        ))
        .getSingleOrNull();
  }

  Future<List<ContentHymnTranslation>> getHymnsForCategory(
    String categoryId,
    String languageCode,
  ) async {
    final relationships = await (_database.select(
      _database.contentHymnCategories,
    )..where((row) => row.categoryId.equals(categoryId))).get();

    if (relationships.isEmpty) return [];

    final hymnIds = relationships.map((row) => row.hymnId).toList();

    return (_database.select(_database.contentHymnTranslations)
          ..where(
            (hymn) =>
                hymn.hymnId.isIn(hymnIds) &
                hymn.languageCode.equals(languageCode),
          )
          ..orderBy([(hymn) => OrderingTerm.asc(hymn.title)]))
        .get();
  }

  Future<void> _saveCursor(dynamic value) async {
    await _database
        .into(_database.contentSyncMetadataTable)
        .insertOnConflictUpdate(
          ContentSyncMetadataTableCompanion.insert(
            key: 'cursor',
            value: _string(value),
          ),
        );
  }

  List<Map<String, dynamic>> _maps(dynamic value) {
    if (value is! List) return [];

    return value
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }

  List<String> _stringIds(dynamic value) {
    if (value is! List) return [];

    return value.map(_string).toList();
  }

  String _string(dynamic value) => value?.toString() ?? '';

  DateTime? _date(dynamic value) {
    if (value == null) return null;
    return DateTime.tryParse(value.toString());
  }

  Future<Map<String, int>> getContentCounts() async {
    final languages = await (_database.selectOnly(
      _database.contentLanguages,
    )..addColumns([_database.contentLanguages.id])).get();

    final categories = await (_database.selectOnly(
      _database.contentCategories,
    )..addColumns([_database.contentCategories.id])).get();

    final hymns = await (_database.selectOnly(
      _database.contentHymns,
    )..addColumns([_database.contentHymns.id])).get();

    final translations = await (_database.selectOnly(
      _database.contentHymnTranslations,
    )..addColumns([_database.contentHymnTranslations.translationId])).get();

    final relationships = await (_database.selectOnly(
      _database.contentHymnCategories,
    )..addColumns([_database.contentHymnCategories.hymnId])).get();

    return {
      'languages': languages.length,
      'categories': categories.length,
      'hymns': hymns.length,
      'translations': translations.length,
      'relationships': relationships.length,
    };
  }

  Future<List<ContentHymnTranslation>> getHymnTranslations(String hymnId) {
    return (_database.select(
      _database.contentHymnTranslations,
    )..where((row) => row.hymnId.equals(hymnId))).get();
  }

  Future<List<ContentHymnCategory>> getCategoriesForHymn(String hymnId) {
    return (_database.select(
      _database.contentHymnCategories,
    )..where((row) => row.hymnId.equals(hymnId))).get();
  }

  Future<List<ContentHymnTranslation>> getAllHymnTranslations(
    String languageCode,
  ) {
    return (_database.select(_database.contentHymnTranslations)
          ..where((row) => row.languageCode.equals(languageCode))
          ..orderBy([(row) => OrderingTerm.asc(row.title)]))
        .get();
  }
}
