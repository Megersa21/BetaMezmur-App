import 'package:file_saver/file_saver.dart';
import 'package:flutter/foundation.dart';

enum HymnExportFormat { png, jpg, pdf }

class HymnExportService {
  static Future<void> save({
    required String fileName,
    required Uint8List bytes,
    required HymnExportFormat format,
  }) async {
    switch (format) {
      case HymnExportFormat.png:
        await _saveImage(
          fileName: fileName,
          bytes: bytes,
          extension: 'png',
          mimeType: MimeType.png,
        );
        break;

      case HymnExportFormat.jpg:
        await _saveImage(
          fileName: fileName,
          bytes: bytes,
          extension: 'jpg',
          mimeType: MimeType.jpeg,
        );
        break;

      case HymnExportFormat.pdf:
        await _savePdf(fileName: fileName, bytes: bytes);
        break;
    }
  }

  static Future<void> _saveImage({
    required String fileName,
    required Uint8List bytes,
    required String extension,
    required MimeType mimeType,
  }) async {
    if (kIsWeb) {
      await FileSaver.instance.saveFile(
        name: fileName,
        bytes: bytes,
        fileExtension: extension,
        mimeType: mimeType,
      );
      return;
    }

    if (defaultTargetPlatform == TargetPlatform.android ||
        defaultTargetPlatform == TargetPlatform.iOS) {
      await FileSaver.instance.saveToGallery(
        name: fileName,
        bytes: bytes,
        fileExtension: extension,
        mimeType: mimeType,
        album: 'BetaMezmur',
      );
      return;
    }

    await FileSaver.instance.saveFile(
      name: fileName,
      bytes: bytes,
      fileExtension: extension,
      mimeType: mimeType,
    );
  }

  static Future<void> _savePdf({
    required String fileName,
    required Uint8List bytes,
  }) async {
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.iOS) {
      await FileSaver.instance.saveFile(
        name: fileName,
        bytes: bytes,
        fileExtension: 'pdf',
        mimeType: MimeType.pdf,
      );
      return;
    }

    await FileSaver.instance.saveToDownloads(
      name: fileName,
      bytes: bytes,
      fileExtension: 'pdf',
      mimeType: MimeType.pdf,
      subfolder: 'BetaMezmur',
    );
  }
}
