import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'content_repository_provider.dart';

final contentSyncProvider = FutureProvider<void>((ref) async {
  final repository = ref.watch(contentRepositoryProvider);
  await repository.sync();
});
