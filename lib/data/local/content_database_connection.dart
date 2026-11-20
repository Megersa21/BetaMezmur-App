import 'package:drift/drift.dart';

import 'content_database_connection_native.dart'
    if (dart.library.js_interop) 'content_database_connection_web.dart'
    as platform;

QueryExecutor createContentDatabaseConnection() {
  return platform.createContentDatabaseConnection();
}
