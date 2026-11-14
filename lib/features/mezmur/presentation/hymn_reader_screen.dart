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

  const HymnReaderScreen({super.key, required this.hymnId});

  @override
  ConsumerState<HymnReaderScreen> createState() => _HymnReaderScreenState();
}

class _HymnReaderScreenState extends ConsumerState<HymnReaderScreen> {
  late String _activeHymnId;

  final GlobalKey _hymnCardKey = GlobalKey();

  double _fontSize = 17.0;
  bool _isExporting = false;

  static const double _minFontSize = 10.0;
  static const double _maxFontSize = 30.0;

  @override
  void initState() {
    super.initState();
    _activeHymnId = widget.hymnId;
  }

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

  void _shareLyrics(String title, String lyrics) {
    SharePlus.instance.share(
      ShareParams(
        text: '$title\n\n$lyrics\n\n— BetaMezmur App',
        subject: title,
      ),
    );
  }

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

  Future<void> _showExportOptions({
    required HymnItem hymn,
    required bool isOromo,
  }) async {
    if (_isExporting) return;

    final selectedFormat = await showModalBottomSheet<HymnExportFormat>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (sheetContext) {
        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 42,
                    height: 4,
                    decoration: BoxDecoration(
                      color: AppColors.lightBorder,
                      borderRadius: BorderRadius.circular(10),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                Text(
                  isOromo ? 'Akkaataa kuusuu filadhu' : 'የማስቀመጫ ቅርጸት ይምረጡ',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.bold,
                    color: AppColors.lightText,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  isOromo
                      ? 'Faarfannaa kana bilisaan kuusi'
                      : 'ይህን መዝሙር በመረጡት ቅርጸት ያስቀምጡ',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 13,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
                const SizedBox(height: 16),
                _exportOption(
                  context: sheetContext,
                  format: HymnExportFormat.png,
                  icon: Icons.image_outlined,
                  title: 'PNG',
                  subtitle: isOromo
                      ? 'Suuraa qulqullina olaanaa'
                      : 'ከፍተኛ ጥራት ያለው ምስል',
                ),
                _exportOption(
                  context: sheetContext,
                  format: HymnExportFormat.jpg,
                  icon: Icons.photo_outlined,
                  title: 'JPG',
                  subtitle: isOromo ? 'Suuraa salphaa' : 'የምስል ፋይል',
                ),
                _exportOption(
                  context: sheetContext,
                  format: HymnExportFormat.pdf,
                  icon: Icons.picture_as_pdf_outlined,
                  title: 'PDF',
                  subtitle: isOromo ? 'Galmee PDF' : 'የPDF ሰነድ',
                ),
              ],
            ),
          ),
        );
      },
    );

    if (selectedFormat == null || !mounted) return;

    await _exportHymn(hymn: hymn, format: selectedFormat, isOromo: isOromo);
  }

  Widget _exportOption({
    required BuildContext context,
    required HymnExportFormat format,
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 4),
      leading: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          color: AppColors.primaryLight,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, color: AppColors.primary, size: 23),
      ),
      title: Text(
        title,
        style: const TextStyle(
          fontWeight: FontWeight.bold,
          color: AppColors.lightText,
        ),
      ),
      subtitle: Text(
        subtitle,
        style: const TextStyle(
          fontSize: 12,
          color: AppColors.lightSecondaryText,
        ),
      ),
      trailing: const Icon(
        Icons.chevron_right_rounded,
        color: AppColors.lightSecondaryText,
      ),
      onTap: () => Navigator.pop(context, format),
    );
  }

  Future<void> _exportHymn({
    required HymnItem hymn,
    required HymnExportFormat format,
    required bool isOromo,
  }) async {
    if (_isExporting) return;

    setState(() => _isExporting = true);

    try {
      // Capture the rendered hymn content so Ethiopian fonts and
      // the current font size are preserved in the exported file.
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

          // Use a custom page size based on the captured card.
          // This keeps the complete hymn readable without cropping it.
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
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_rounded),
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

    final allCategoryHymns = MockHymnsData.getHymnsForCategory(hymn.categoryId);

    return Scaffold(
      backgroundColor: AppColors.lightBackground,

      // APP BAR
      appBar: AppBar(
        leadingWidth: 104,
        leading: Row(
          children: [
            IconButton(
              icon: const Icon(Icons.arrow_back_rounded),
              tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
              onPressed: () => context.pop(),
            ),
            Builder(
              builder: (ctx) => IconButton(
                icon: const Icon(
                  Icons.format_list_bulleted_rounded,
                  color: AppColors.primary,
                ),
                tooltip: isOromo
                    ? 'Faarfannaawwan Ramaddii Kanaa'
                    : 'የዚህ ምድብ ሌሎች መዝሙራት',
                onPressed: () => Scaffold.of(ctx).openDrawer(),
              ),
            ),
          ],
        ),
        title: Text(
          categoryName,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: AppColors.lightSecondaryText,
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
                        color:
                            category?.accentColor.withValues(alpha: 0.15) ??
                            AppColors.primaryLight,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        category?.icon ?? Icons.auto_stories_rounded,
                        color: category?.accentColor ?? AppColors.primary,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            categoryName,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: AppColors.lightText,
                            ),
                          ),
                          Text(
                            isOromo
                                ? '${allCategoryHymns.length} Faarfannaawwan'
                                : '${allCategoryHymns.length} መዝሙራት',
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
                  itemCount: allCategoryHymns.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 6),
                  itemBuilder: (context, index) {
                    final h = allCategoryHymns[index];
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
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppColors.lightBorder),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.format_size_rounded,
                    size: 20,
                    color: AppColors.primary,
                  ),
                  const SizedBox(width: 10),
                  Text(
                    isOromo ? 'Guddina Qubee:' : 'የፊደል መጠን፡',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: AppColors.lightText,
                    ),
                  ),
                  const Spacer(),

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

            // HYMN CARD
            Expanded(
              child: SingleChildScrollView(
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
                            onPressed: () => _shareLyrics(title, lyrics),
                          ),
                          _cardAction(
                            icon: _isExporting
                                ? Icons.hourglass_top_rounded
                                : Icons.file_download_outlined,
                            color: AppColors.primary,
                            tooltip: isOromo ? 'Kuusi' : 'አስቀምጥ',
                            onPressed: _isExporting
                                ? null
                                : () => _showExportOptions(
                                    hymn: hymn,
                                    isOromo: isOromo,
                                  ),
                          ),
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

                              Text(
                                title,
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  fontSize: 22,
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
