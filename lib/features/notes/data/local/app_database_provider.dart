import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../database/database_connection.dart';
import 'app_database.dart';

final appDatabaseProvider = Provider<AppDatabase>((ref) {
  final database = AppDatabase(createDatabaseConnection());

  ref.onDispose(() {
    database.close();
  });

  return database;
});
