import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'content_database.dart';
import 'content_database_connection.dart';

final contentDatabaseProvider = Provider<ContentDatabase>((ref) {
  final database = ContentDatabase(createContentDatabaseConnection());

  ref.onDispose(database.close);

  return database;
});
