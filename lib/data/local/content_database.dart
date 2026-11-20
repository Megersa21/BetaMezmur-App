import 'package:drift/drift.dart';

import 'content_tables.dart';

part 'content_database.g.dart';

@DriftDatabase(
  tables: [
    ContentLanguages,
    ContentCategories,
    ContentCategoryTranslations,
    ContentHymns,
    ContentHymnTranslations,
    ContentHymnCategories,
    ContentSyncMetadataTable,
  ],
)
class ContentDatabase extends _$ContentDatabase {
  ContentDatabase(super.executor);

  @override
  int get schemaVersion => 1;
}
