import 'dart:io';

import 'package:path_provider/path_provider.dart';

Future<Map<String, int?>> getStorageInfo() async {
  final directory = await getApplicationDocumentsDirectory();

  Future<int?> fileSize(String name) async {
    final file = File('${directory.path}/$name');

    if (!await file.exists()) {
      return 0;
    }

    return file.length();
  }

  return {
    'content': await fileSize('betamezmur_content.sqlite'),
    'notes': await fileSize('betamezmur_notes.sqlite'),
    'web': 0,
  };
}
