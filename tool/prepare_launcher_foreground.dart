import 'dart:io';

import 'package:image/image.dart' as img;

void main() {
  const inputPath = 'lib/assets/branding/betamezmur_symbol_transparent.png';
  const outputPath = 'lib/assets/branding/betamezmur_symbol_adaptive.png';

  final inputFile = File(inputPath);

  if (!inputFile.existsSync()) {
    print('ERROR: Original logo file was not found: $inputPath');
    return;
  }

  final source = img.decodeImage(inputFile.readAsBytesSync());

  if (source == null) {
    print('ERROR: Could not decode the PNG image.');
    return;
  }

  int minX = source.width;
  int minY = source.height;
  int maxX = -1;
  int maxY = -1;

  // Find the visible logo, ignoring transparent pixels.
  for (int y = 0; y < source.height; y++) {
    for (int x = 0; x < source.width; x++) {
      if (source.getPixel(x, y).a > 10) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    print('ERROR: No visible logo was found.');
    return;
  }

  final cropped = img.copyCrop(
    source,
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1,
  );

  // Increase the logo size from 68% to 82%.
  const logoScale = 0.82;

  final targetSize =
      (source.width < source.height ? source.width : source.height) * logoScale;

  final scale =
      targetSize /
      (cropped.width > cropped.height ? cropped.width : cropped.height);

  final newWidth = (cropped.width * scale).round();
  final newHeight = (cropped.height * scale).round();

  final enlarged = img.copyResize(
    cropped,
    width: newWidth,
    height: newHeight,
    interpolation: img.Interpolation.cubic,
  );

  // Create a transparent canvas with the original dimensions.
  final canvas = img.Image(
    width: source.width,
    height: source.height,
    numChannels: 4,
  );

  img.fill(canvas, color: img.ColorRgba8(0, 0, 0, 0));

  // Center the enlarged logo.
  img.compositeImage(
    canvas,
    enlarged,
    dstX: (source.width - newWidth) ~/ 2,
    dstY: (source.height - newHeight) ~/ 2,
  );

  File(outputPath).writeAsBytesSync(img.encodePng(canvas));

  print('SUCCESS: New adaptive foreground created.');
  print('Original dimensions: ${source.width} x ${source.height}');
  print('New logo dimensions: $newWidth x $newHeight');
  print('Logo scale: 82%');
  print('Output: $outputPath');
}
