import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../local/content_database_provider.dart';
import '../remote/content_api_client.dart';
import 'content_repository.dart';

final contentApiClientProvider = Provider<ContentApiClient>((ref) {
  return ContentApiClient();
});

final contentRepositoryProvider = Provider<ContentRepository>((ref) {
  return ContentRepository(
    database: ref.watch(contentDatabaseProvider),
    apiClient: ref.watch(contentApiClientProvider),
  );
});
