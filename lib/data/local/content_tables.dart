import 'package:drift/drift.dart';

@DataClassName('ContentLanguage')
class ContentLanguages extends Table {
  TextColumn get id => text()();

  TextColumn get code => text()();

  TextColumn get name => text()();

  TextColumn get nativeName => text()();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ContentCategory')
class ContentCategories extends Table {
  TextColumn get id => text()();

  TextColumn get slug => text()();

  BoolColumn get isActive => boolean().withDefault(const Constant(true))();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ContentCategoryTranslation')
class ContentCategoryTranslations extends Table {
  TextColumn get id => text()();

  TextColumn get categoryId => text()();

  TextColumn get languageId => text()();

  TextColumn get languageCode => text()();

  TextColumn get name => text()();

  TextColumn get description => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ContentHymn')
class ContentHymns extends Table {
  TextColumn get id => text()();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ContentHymnTranslation')
class ContentHymnTranslations extends Table {
  TextColumn get translationId => text()();

  TextColumn get hymnId => text()();

  TextColumn get languageId => text()();

  TextColumn get languageCode => text()();

  TextColumn get revisionId => text()();

  IntColumn get revisionNumber => integer()();

  TextColumn get title => text()();

  TextColumn get lyrics => text()();

  DateTimeColumn get publishedAt => dateTime().nullable()();

  @override
  Set<Column> get primaryKey => {translationId};
}

@DataClassName('ContentHymnCategory')
class ContentHymnCategories extends Table {
  TextColumn get hymnId => text()();

  TextColumn get categoryId => text()();

  @override
  Set<Column> get primaryKey => {hymnId, categoryId};
}

@DataClassName('ContentSyncMetadata')
class ContentSyncMetadataTable extends Table {
  TextColumn get key => text()();

  TextColumn get value => text()();

  @override
  Set<Column> get primaryKey => {key};
}
