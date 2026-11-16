import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image/image.dart' as img;
import 'package:pdf/widgets.dart' as pw;
import 'package:pdf/pdf.dart' as pdf;
import 'package:share_plus/share_plus.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../favorites/data/favorites_provider.dart';
import '../data/hymn_export_service.dart';
import '../domain/mock_hymns_data.dart';

class HymnReaderScreen extends ConsumerStatefulWidget {
  final String hymnId;
  final bool openedFromFavorites;

  const HymnReaderScreen({
    super.key,
    required this.hymnId,
    this.openedFromFavorites = false,
  });

  @override
  ConsumerState<HymnReaderScreen> createState() => _HymnReaderScreenState();
}

class _HymnReaderScreenState extends ConsumerState<HymnReaderScreen> {
  late String _activeHymnId;

  final GlobalKey _hymnCardKey = GlobalKey();
  final ScrollController _readerScrollController = ScrollController();

  double _fontSize = 17.0;
  bool _isExporting = false;

  static const double _minFontSize = 10.0;
  static const double _maxFontSize = 30.0;

  @override
  void initState() {
    super.initState();
    _activeHymnId = widget.hymnId;
  }

  @override
  void dispose() {
    _readerScrollController.dispose();
    super.dispose();
  }

  // FONT SIZE CONTROLS

  void _increaseFontSize() {
    if (_fontSize < _maxFontSize) {
      setState(() {
        _fontSize = (_fontSize + 2).clamp(_minFontSize, _maxFontSize);
      });
    }
  }

  void _decreaseFontSize() {
    if (_fontSize > _minFontSize) {
      setState(() {
        _fontSize = (_fontSize - 2).clamp(_minFontSize, _maxFontSize);
      });
    }
  }

  // PREVIOUS / NEXT HYMN NAVIGATION

  void _goToHymn(HymnItem hymn) {
    if (_isExporting) return;

    setState(() {
      _activeHymnId = hymn.id;
    });

    if (_readerScrollController.hasClients) {
      _readerScrollController.animateTo(
        0,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeInOut,
      );
    }
  }

  Widget _buildHymnNavigation({
    required List<HymnItem> hymns,
    required int currentIndex,
    required bool isOromo,
  }) {
    final hasPrevious = currentIndex > 0;
    final hasNext = currentIndex < hymns.length - 1;

    final previousHymn = hasPrevious ? hymns[currentIndex - 1] : null;
    final nextHymn = hasNext ? hymns[currentIndex + 1] : null;

    return Padding(
      padding: const EdgeInsets.only(top: 16),
      child: Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: hasPrevious ? () => _goToHymn(previousHymn!) : null,
              icon: const Icon(Icons.chevron_left_rounded, size: 18),
              label: Text(
                isOromo ? 'Kan Duraa' : 'ቀዳሚ',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              style: OutlinedButton.styleFrom(
                foregroundColor: AppColors.primaryDark,
                disabledForegroundColor: AppColors.lightSecondaryText
                    .withValues(alpha: 0.4),
                side: const BorderSide(color: AppColors.primary),
                minimumSize: const Size(0, 38),
                padding: const EdgeInsets.symmetric(horizontal: 8),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                visualDensity: VisualDensity.compact,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: ElevatedButton.icon(
              onPressed: hasNext ? () => _goToHymn(nextHymn!) : null,
              icon: const Icon(Icons.chevron_right_rounded, size: 18),
              label: Text(
                isOromo ? 'Kan Itti Aanu' : 'ቀጣይ',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w600,
                ),
              ),
              iconAlignment: IconAlignment.end,
              style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.primary,
                foregroundColor: Colors.white,
                disabledBackgroundColor: AppColors.lightBorder,
                disabledForegroundColor: AppColors.lightSecondaryText
                    .withValues(alpha: 0.5),
                elevation: 0,
                minimumSize: const Size(0, 38),
                padding: const EdgeInsets.symmetric(horizontal: 8),
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                visualDensity: VisualDensity.compact,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  // COPY LYRICS

  void _copyLyrics(String title, String lyrics, bool isOromo) {
    Clipboard.setData(ClipboardData(text: '$title\n\n$lyrics'));

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isOromo ? 'Waraabbiin faarfannaa garagalfameera' : 'የመዝሙሩ ግጥም ተገልብጧል',
        ),
        duration: const Duration(seconds: 2),
        backgroundColor: AppColors.primaryDark,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  // SHARE HYMN AS IMAGE ONLY

  Future<void> _shareHymnAsImage({
    required HymnItem hymn,
    required bool isOromo,
  }) async {
    if (_isExporting) return;

    setState(() => _isExporting = true);

    try {
      final renderObject = _hymnCardKey.currentContext?.findRenderObject();

      if (renderObject is! RenderRepaintBoundary) {
        throw Exception('Could not capture the hymn card.');
      }

      final ui.Image capturedImage = await renderObject.toImage(pixelRatio: 3);

      ByteData? byteData;

      try {
        byteData = await capturedImage.toByteData(
          format: ui.ImageByteFormat.png,
        );
      } finally {
        capturedImage.dispose();
      }

      if (byteData == null) {
        throw Exception('Could not create the hymn image.');
      }

      final pngBytes = byteData.buffer.asUint8List();
      final fileName = 'BetaMezmur_${hymn.hymnNumber}.png';

      await SharePlus.instance.share(
        ShareParams(
          files: [
            XFile.fromData(pngBytes, mimeType: 'image/png', name: fileName),
          ],
        ),
      );
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Suuraa qooduun hin danda\'amne. Irra deebi\'ii yaali.'
                : 'ምስሉን ማጋራት አልተቻለም። እንደገና ይሞክሩ።',
          ),
          duration: const Duration(seconds: 3),
          backgroundColor: Colors.red,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isExporting = false);
      }
    }
  }

  // FAVORITE

  Future<void> _toggleFavorite(HymnItem hymn) async {
    final wasAdded = await ref
        .read(favoriteHymnsProvider.notifier)
        .toggleFavorite(hymn.id);

    if (!mounted) return;

    final language = ref.read(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          wasAdded
              ? (isOromo ? 'Favorites irratti dabalameera' : 'ወደ ተወዳጆች ታክሏል')
              : (isOromo ? 'Favorites keessaa haqameera' : 'ከተወዳጆች ተወግዷል'),
        ),
        duration: const Duration(seconds: 2),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  // DOWNLOAD DROPDOWN

  Widget _downloadAction({required HymnItem hymn, required bool isOromo}) {
    return PopupMenuButton<HymnExportFormat>(
      enabled: !_isExporting,
      tooltip: isOromo ? 'Kuusi' : 'አስቀምጥ',
      icon: Icon(
        _isExporting
            ? Icons.hourglass_top_rounded
            : Icons.file_download_outlined,
        size: 19,
        color: AppColors.primary,
      ),
      padding: EdgeInsets.zero,
      constraints: const BoxConstraints(minWidth: 34, minHeight: 36),
      color: Colors.white,
      elevation: 8,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      position: PopupMenuPosition.over,
      onSelected: (format) {
        _exportHymn(hymn: hymn, format: format, isOromo: isOromo);
      },
      itemBuilder: (context) => [
        const PopupMenuItem(
          value: HymnExportFormat.png,
          child: Row(
            children: [
              Icon(Icons.image_outlined, color: AppColors.primary, size: 20),
              SizedBox(width: 12),
              Text(
                'PNG',
                style: TextStyle(
                  color: AppColors.lightText,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        const PopupMenuItem(
          value: HymnExportFormat.jpg,
          child: Row(
            children: [
              Icon(Icons.photo_outlined, color: AppColors.primary, size: 20),
              SizedBox(width: 12),
              Text(
                'JPG',
                style: TextStyle(
                  color: AppColors.lightText,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
        const PopupMenuItem(
          value: HymnExportFormat.pdf,
          child: Row(
            children: [
              Icon(
                Icons.picture_as_pdf_outlined,
                color: AppColors.primary,
                size: 20,
              ),
              SizedBox(width: 12),
              Text(
                'PDF',
                style: TextStyle(
                  color: AppColors.lightText,
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  // EXPORT HYMN

  Future<void> _exportHymn({
    required HymnItem hymn,
    required HymnExportFormat format,
    required bool isOromo,
  }) async {
    if (_isExporting) return;

    setState(() => _isExporting = true);

    try {
      final renderObject = _hymnCardKey.currentContext?.findRenderObject();

      if (renderObject is! RenderRepaintBoundary) {
        throw Exception('Could not capture the hymn card.');
      }

      final ui.Image capturedImage = await renderObject.toImage(pixelRatio: 3);

      final byteData = await capturedImage.toByteData(
        format: ui.ImageByteFormat.png,
      );

      capturedImage.dispose();

      if (byteData == null) {
        throw Exception('Could not create the hymn image.');
      }

      final pngBytes = byteData.buffer.asUint8List();
      final safeFileName = 'BetaMezmur_${hymn.hymnNumber}';

      late Uint8List exportBytes;

      switch (format) {
        case HymnExportFormat.png:
          exportBytes = pngBytes;
          break;

        case HymnExportFormat.jpg:
          final decodedImage = img.decodeImage(pngBytes);

          if (decodedImage == null) {
            throw Exception('Could not convert the hymn image.');
          }

          exportBytes = Uint8List.fromList(
            img.encodeJpg(decodedImage, quality: 95),
          );
          break;

        case HymnExportFormat.pdf:
          final decodedImage = img.decodeImage(pngBytes);

          if (decodedImage == null) {
            throw Exception('Could not prepare the PDF.');
          }

          final pdfDocument = pw.Document();
          final pdfImage = pw.MemoryImage(pngBytes);

          const double pixelToPoint = 0.75 / 3;

          final pageWidth = decodedImage.width * pixelToPoint;
          final pageHeight = decodedImage.height * pixelToPoint;

          pdfDocument.addPage(
            pw.Page(
              pageFormat: pdf.PdfPageFormat(
                pageWidth,
                pageHeight,
                marginAll: 0,
              ),
              build: (_) => pw.Image(
                pdfImage,
                width: pageWidth,
                height: pageHeight,
                fit: pw.BoxFit.fill,
              ),
            ),
          );

          exportBytes = Uint8List.fromList(await pdfDocument.save());
          break;
      }

      await HymnExportService.save(
        fileName: safeFileName,
        bytes: exportBytes,
        format: format,
      );

      if (!mounted) return;

      final formatName = format.name.toUpperCase();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Faarfannaan akka $formatName kuufameera'
                : 'መዝሙሩ በ$formatName ተቀምጧል',
          ),
          duration: const Duration(seconds: 3),
          backgroundColor: AppColors.primaryDark,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Kuusuu hin dandeenye. Irra deebi\'ii yaali.'
                : 'ማስቀመጥ አልተቻለም። እንደገና ይሞክሩ።',
          ),
          duration: const Duration(seconds: 3),
          backgroundColor: Colors.red.shade700,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isExporting = false);
      }
    }
  }

  // MAIN SCREEN

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final favoriteSet = ref.watch(favoriteHymnsProvider);
    final hymn = MockHymnsData.getHymn(_activeHymnId);

    if (hymn == null) {
      return Scaffold(
        backgroundColor: AppColors.lightBackground,
        appBar: AppBar(
          backgroundColor: Colors.white,
          foregroundColor: AppColors.lightText,
          surfaceTintColor: Colors.transparent,
          elevation: 2,
          scrolledUnderElevation: 2,
          centerTitle: true,
          shape: const RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
          ),
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
            onPressed: () => context.pop(),
          ),
        ),
        body: Center(
          child: Text(
            isOromo ? 'Mezmurri hin argamne' : 'መዝሙሩ አልተገኘም',
            style: const TextStyle(
              fontSize: 16,
              color: AppColors.lightSecondaryText,
            ),
          ),
        ),
      );
    }

    final isFavorite = favoriteSet.contains(hymn.id);
    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
    final lyrics = isOromo ? hymn.oromoLyrics : hymn.amharicLyrics;

    final category = MockHymnsData.getCategory(hymn.categoryId);

    final categoryName = category != null
        ? (isOromo ? category.oromoName : category.amharicName)
        : '';

    // Choose the correct list according to the reader's entry point.
    final allCategoryHymns = MockHymnsData.getHymnsForCategory(hymn.categoryId);

    final readerHymns = widget.openedFromFavorites
        ? MockHymnsData.hymns
              .where((item) => favoriteSet.contains(item.id))
              .toList()
        : allCategoryHymns;

    final currentIndex = readerHymns.indexWhere((item) => item.id == hymn.id);

    final readerTitle = widget.openedFromFavorites
        ? (isOromo ? 'Faarfannaawwan Jaallataman' : 'የተወደዱ መዝሙሮች')
        : categoryName;

    final drawerIcon = widget.openedFromFavorites
        ? Icons.favorite_rounded
        : (category?.icon ?? Icons.auto_stories_rounded);

    final drawerAccentColor = widget.openedFromFavorites
        ? Colors.red
        : (category?.accentColor ?? AppColors.primary);

    return Scaffold(
      backgroundColor: AppColors.lightBackground,

      // APP BAR
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: AppColors.lightText,
        surfaceTintColor: Colors.transparent,
        elevation: 2,
        scrolledUnderElevation: 2,
        centerTitle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
        ),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded, size: 20),
          tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
          onPressed: () => context.pop(),
        ),
        title: Text(
          readerTitle,
          style: const TextStyle(
            color: AppColors.lightText,
            fontSize: 20,
            fontWeight: FontWeight.bold,
            letterSpacing: -0.2,
          ),
        ),
      ),

      // LEFT-SIDE HYMN LIST DRAWER
      drawer: Drawer(
        backgroundColor: Colors.white,
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 18,
                ),
                decoration: const BoxDecoration(
                  color: AppColors.lightBackground,
                  border: Border(
                    bottom: BorderSide(color: AppColors.lightBorder, width: 1),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: widget.openedFromFavorites
                            ? Colors.red.withValues(alpha: 0.12)
                            : (category?.accentColor.withValues(alpha: 0.15) ??
                                  AppColors.primaryLight),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        drawerIcon,
                        color: drawerAccentColor,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            readerTitle,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: AppColors.lightText,
                            ),
                          ),
                          Text(
                            isOromo
                                ? '${readerHymns.length} Faarfannaawwan'
                                : '${readerHymns.length} መዝሙራት',
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.lightSecondaryText,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.close_rounded, size: 22),
                      onPressed: () => Navigator.pop(context),
                    ),
                  ],
                ),
              ),

              Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 8),
                child: Text(
                  isOromo ? 'Faarfannaa filadhuu dubbisi:' : 'መዝሙር ይምረጡና ያንብቡ፡',
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
              ),

              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 6,
                  ),
                  itemCount: readerHymns.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 6),
                  itemBuilder: (context, index) {
                    final h = readerHymns[index];
                    final hTitle = isOromo ? h.oromoTitle : h.amharicTitle;
                    final isCurrent = h.id == _activeHymnId;

                    return Container(
                      decoration: BoxDecoration(
                        color: isCurrent
                            ? AppColors.primaryLight
                            : Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                        border: isCurrent
                            ? Border.all(color: AppColors.primary, width: 1.5)
                            : null,
                      ),
                      child: ListTile(
                        dense: true,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                        leading: Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            color: isCurrent
                                ? AppColors.primary
                                : AppColors.lightBackground,
                            shape: BoxShape.circle,
                          ),
                          child: Center(
                            child: Text(
                              '${h.hymnNumber}',
                              style: TextStyle(
                                fontSize: 13,
                                fontWeight: FontWeight.bold,
                                color: isCurrent
                                    ? Colors.white
                                    : AppColors.lightText,
                              ),
                            ),
                          ),
                        ),
                        title: Text(
                          hTitle,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: isCurrent
                                ? FontWeight.bold
                                : FontWeight.w500,
                            color: isCurrent
                                ? AppColors.primaryDark
                                : AppColors.lightText,
                          ),
                        ),
                        trailing: isCurrent
                            ? const Icon(
                                Icons.check_circle_rounded,
                                color: AppColors.primary,
                                size: 18,
                              )
                            : null,
                        onTap: () {
                          setState(() {
                            _activeHymnId = h.id;
                          });

                          Navigator.pop(context);

                          if (_readerScrollController.hasClients) {
                            _readerScrollController.jumpTo(0);
                          }
                        },
                      ),
                    );
                  },
                ),
              ),
            ],
          ),
        ),
      ),

      // LYRICS BODY
      body: SafeArea(
        child: Column(
          children: [
            // FONT SIZE CONTROLS
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 20, vertical: 8),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.lightBorder),
              ),
              child: Row(
                children: [
                  // HYMN LIST ICON - LEFT SIDE
                  Builder(
                    builder: (ctx) => IconButton(
                      icon: const Icon(
                        Icons.format_list_bulleted_rounded,
                        color: AppColors.primary,
                        size: 22,
                      ),
                      tooltip: widget.openedFromFavorites
                          ? (isOromo
                                ? 'Faarfannaawwan Jaallataman'
                                : 'የተወደዱ መዝሙሮች')
                          : (isOromo
                                ? 'Faarfannaawwan Ramaddii Kanaa'
                                : 'የዚህ ምድብ ሌሎች መዝሙራት'),
                      onPressed: () => Scaffold.of(ctx).openDrawer(),
                      visualDensity: VisualDensity.compact,
                      padding: EdgeInsets.zero,
                      constraints: const BoxConstraints(
                        minWidth: 36,
                        minHeight: 36,
                      ),
                    ),
                  ),

                  const Spacer(),

                  // FONT SIZE ICON AND CONTROLS
                  const Icon(
                    Icons.format_size_rounded,
                    size: 20,
                    color: AppColors.primary,
                  ),
                  const SizedBox(width: 8),

                  InkWell(
                    borderRadius: BorderRadius.circular(8),
                    onTap: _fontSize > _minFontSize ? _decreaseFontSize : null,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _fontSize > _minFontSize
                            ? AppColors.primaryLight
                            : AppColors.lightBackground,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        'A-',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: _fontSize > _minFontSize
                              ? AppColors.primaryDark
                              : AppColors.lightSecondaryText.withValues(
                                  alpha: 0.5,
                                ),
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(width: 8),

                  Text(
                    '${_fontSize.toInt()}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.bold,
                      color: AppColors.lightText,
                    ),
                  ),

                  const SizedBox(width: 8),

                  InkWell(
                    borderRadius: BorderRadius.circular(8),
                    onTap: _fontSize < _maxFontSize ? _increaseFontSize : null,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _fontSize < _maxFontSize
                            ? AppColors.primaryLight
                            : AppColors.lightBackground,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        'A+',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.bold,
                          color: _fontSize < _maxFontSize
                              ? AppColors.primaryDark
                              : AppColors.lightSecondaryText.withValues(
                                  alpha: 0.5,
                                ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // HYMN CARD AND NAVIGATION
            Expanded(
              child: SingleChildScrollView(
                controller: _readerScrollController,
                physics: const BouncingScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 18,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(22),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.03),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      // ACTIONS ON THE HYMN CARD
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              isOromo
                                  ? 'Faarfannaa ${hymn.hymnNumber}'
                                  : 'መዝሙር ${hymn.hymnNumber}',
                              style: const TextStyle(
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                                color: AppColors.primaryDark,
                              ),
                            ),
                          ),
                          _cardAction(
                            icon: isFavorite
                                ? Icons.favorite_rounded
                                : Icons.favorite_border_rounded,
                            color: isFavorite ? Colors.red : AppColors.primary,
                            tooltip: isFavorite
                                ? (isOromo
                                      ? 'Favorites irraa haqi'
                                      : 'ከተወዳጆች አስወግድ')
                                : (isOromo
                                      ? 'Favorites irratti dabali'
                                      : 'ወደ ተወዳጆች ጨምር'),
                            onPressed: () => _toggleFavorite(hymn),
                          ),
                          _cardAction(
                            icon: Icons.copy_rounded,
                            tooltip: isOromo ? 'Garagalchi' : 'ገልብጥ',
                            onPressed: () =>
                                _copyLyrics(title, lyrics, isOromo),
                          ),
                          _cardAction(
                            icon: Icons.share_outlined,
                            tooltip: isOromo ? 'Qoodi' : 'አጋራ',
                            onPressed: _isExporting
                                ? null
                                : () => _shareHymnAsImage(
                                    hymn: hymn,
                                    isOromo: isOromo,
                                  ),
                          ),
                          _downloadAction(hymn: hymn, isOromo: isOromo),
                        ],
                      ),

                      const SizedBox(height: 18),

                      // CAPTURED HYMN CONTENT
                      RepaintBoundary(
                        key: _hymnCardKey,
                        child: Container(
                          width: double.infinity,
                          color: Colors.white,
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 8,
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.center,
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 14,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: AppColors.primaryLight,
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Text(
                                  isOromo
                                      ? 'Faarfannaa ${hymn.hymnNumber}'
                                      : 'መዝሙር ${hymn.hymnNumber}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.primaryDark,
                                  ),
                                ),
                              ),

                              const SizedBox(height: 14),

                              // HYMN HEADING
                              Text(
                                title,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: (_fontSize + 2)
                                      .clamp(15.0, 35.0)
                                      .toDouble(),
                                  fontWeight: FontWeight.bold,
                                  color: AppColors.lightText,
                                  height: 1.4,
                                ),
                              ),

                              const SizedBox(height: 8),

                              Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Container(
                                    width: 30,
                                    height: 1.5,
                                    color: AppColors.primaryLight,
                                  ),
                                  const Padding(
                                    padding: EdgeInsets.symmetric(
                                      horizontal: 8,
                                    ),
                                    child: Icon(
                                      Icons.auto_stories_rounded,
                                      size: 16,
                                      color: AppColors.gold,
                                    ),
                                  ),
                                  Container(
                                    width: 30,
                                    height: 1.5,
                                    color: AppColors.primaryLight,
                                  ),
                                ],
                              ),

                              const SizedBox(height: 24),

                              // HYMN LYRICS
                              SelectableText(
                                lyrics,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: _fontSize,
                                  fontWeight: FontWeight.w400,
                                  color: AppColors.lightText,
                                  height: 1.85,
                                  letterSpacing: 0.2,
                                ),
                              ),

                              const SizedBox(height: 36),

                              Text(
                                'BetaMezmur • ${hymn.authorOrTradition}',
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  fontSize: 12,
                                  color: AppColors.lightSecondaryText,
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),

                      // PREVIOUS AND NEXT BUTTONS
                      if (currentIndex >= 0)
                        _buildHymnNavigation(
                          hymns: readerHymns,
                          currentIndex: currentIndex,
                          isOromo: isOromo,
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // REUSABLE ACTION BUTTON

  Widget _cardAction({
    required IconData icon,
    required String tooltip,
    required VoidCallback? onPressed,
    Color color = AppColors.lightSecondaryText,
  }) {
    return IconButton(
      icon: Icon(icon, size: 19, color: color),
      tooltip: tooltip,
      onPressed: onPressed,
      visualDensity: VisualDensity.compact,
      constraints: const BoxConstraints(minWidth: 34, minHeight: 36),
      padding: EdgeInsets.zero,
    );
  }
}
