import 'storage_info_web.dart'
    if (dart.library.io) 'storage_info_native.dart' as platform;

Future<Map<String, int?>> getStorageInfo() {
  return platform.getStorageInfo();
}
