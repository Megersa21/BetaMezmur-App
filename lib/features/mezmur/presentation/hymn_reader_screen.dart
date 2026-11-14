import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../downloads/data/download_provider.dart';
import '../domain/mock_hymns_data.dart';

class HymnReaderScreen extends ConsumerStatefulWidget {
  final String hymnId;

  const HymnReaderScreen({super.key, required this.hymnId});

  @override
  ConsumerState<HymnReaderScreen> createState() => _HymnReaderScreenState();
}

class _HymnReaderScreenState extends ConsumerState<HymnReaderScreen> {
  late String _activeHymnId;
  double _fontSize = 17.0;
  static const double _minFontSize = 14.0;
  static const double _maxFontSize = 26.0;

  @override
  void initState() {
    super.initState();
    _activeHymnId = widget.hymnId;
  }

  void _increaseFontSize() {
    if (_fontSize < _maxFontSize) {
      setState(() => _fontSize += 2.0);
    }
  }

  void _decreaseFontSize() {
    if (_fontSize > _minFontSize) {
      setState(() => _fontSize -= 2.0);
    }
  }

  void _copyLyrics(String title, String lyrics, bool isOromo) {
    Clipboard.setData(ClipboardData(text: '$title\n\n$lyrics'));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isOromo
              ? 'Waraabbiin faarfannaa garagalfameera'
              : 'የመዝሙሩ ግጥም ተገልብጧል',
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

  void _toggleDownload(HymnItem hymn, bool isOromo) async {
    final wasAdded = await ref
        .read(downloadedHymnsProvider.notifier)
        .toggleDownload(hymn.id);

    if (!mounted) return;

    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          wasAdded
              ? (isOromo
                  ? '«$title» sarara malee dubbisuuf buufameera'
                  : '«$title» ከመስመር ውጭ እንዲነበብ ወርዷል')
              : (isOromo
                  ? '«$title» kuusaa irraa haqameera'
                  : '«$title» ከወረዱት ውስጥ ተሰርዟል'),
        ),
        duration: const Duration(seconds: 2),
        backgroundColor: wasAdded ? AppColors.primaryDark : AppColors.lightSecondaryText,
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final downloadedSet = ref.watch(downloadedHymnsProvider);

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
            style: const TextStyle(fontSize: 16, color: AppColors.lightSecondaryText),
          ),
        ),
      );
    }

    final isDownloaded = downloadedSet.contains(hymn.id);
    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
    final lyrics = isOromo ? hymn.oromoLyrics : hymn.amharicLyrics;
    final category = MockHymnsData.getCategory(hymn.categoryId);
    final categoryName = category != null
        ? (isOromo ? category.oromoName : category.amharicName)
        : '';
    final allCategoryHymns = MockHymnsData.getHymnsForCategory(hymn.categoryId);

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
          onPressed: () => context.pop(),
        ),
        title: Text(
          categoryName,
          style: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
            color: AppColors.lightSecondaryText,
          ),
        ),
        actions: [
          // 1. Download action button
          IconButton(
            icon: Icon(
              isDownloaded
                  ? Icons.download_done_rounded
                  : Icons.file_download_outlined,
              color: isDownloaded ? AppColors.success : AppColors.primary,
            ),
            tooltip: isOromo ? 'Buufadhu' : 'አውርድ',
            onPressed: () => _toggleDownload(hymn, isOromo),
          ),
          // 2. Copy action
          IconButton(
            icon: const Icon(Icons.copy_rounded, size: 20),
            tooltip: isOromo ? 'Garagalchi' : 'ገልብጥ',
            onPressed: () => _copyLyrics(title, lyrics, isOromo),
          ),
          // 3. Share action
          IconButton(
            icon: const Icon(Icons.share_outlined, size: 20),
            tooltip: isOromo ? 'Qoodi' : 'አጋራ',
            onPressed: () => _shareLyrics(title, lyrics),
          ),
          // 4. Menu pop side bar for other hymns in this category
          Builder(
            builder: (ctx) => IconButton(
              icon: const Icon(
                Icons.format_list_bulleted_rounded,
                color: AppColors.primary,
              ),
              tooltip: isOromo
                  ? 'Faarfannaawwan Ramaddii Kanaa'
                  : 'የዚህ ምድብ ሌሎች መዝሙራት',
              onPressed: () => Scaffold.of(ctx).openEndDrawer(),
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),

      // Menu pop side bar (EndDrawer) displaying the rest of the hymns in this category
      endDrawer: Drawer(
        backgroundColor: Colors.white,
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Drawer Header
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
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
                        color: category?.accentColor.withValues(alpha: 0.15) ??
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

              // Subtitle
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 8),
                child: Text(
                  isOromo
                      ? 'Faarfannaa filadhuu dubbisi:'
                      : 'መዝሙር ይምረጡና ያንብቡ፡',
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
              ),

              // List of all hymns in this category
              Expanded(
                child: ListView.separated(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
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
                          Navigator.pop(context); // Close the side menu drawer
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

      body: SafeArea(
        child: Column(
          children: [
            // Distraction-free font controls bar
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
                  // A- button
                  InkWell(
                    borderRadius: BorderRadius.circular(8),
                    onTap: _fontSize > _minFontSize ? _decreaseFontSize : null,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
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
                              : AppColors.lightSecondaryText.withValues(alpha: 0.5),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  // Current font size indicator
                  Text(
                    '${_fontSize.toInt()}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.bold,
                      color: AppColors.lightText,
                    ),
                  ),
                  const SizedBox(width: 8),
                  // A+ button
                  InkWell(
                    borderRadius: BorderRadius.circular(8),
                    onTap: _fontSize < _maxFontSize ? _increaseFontSize : null,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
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
                              : AppColors.lightSecondaryText.withValues(alpha: 0.5),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Lyrics Reader Area
            Expanded(
              child: SingleChildScrollView(
                physics: const BouncingScrollPhysics(),
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 26),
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
                      // Hymn Number Badge & Download Indicator
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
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
                          if (isDownloaded) ...[
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                              decoration: BoxDecoration(
                                color: const Color(0xFFE8F5E9),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.download_done_rounded,
                                    size: 14,
                                    color: AppColors.success,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    isOromo ? 'Buufameera' : 'ወርዷል',
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                      color: AppColors.success,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 14),

                      // Hymn Title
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

                      // Divider decoration
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Container(width: 30, height: 1.5, color: AppColors.primaryLight),
                          const Padding(
                            padding: EdgeInsets.symmetric(horizontal: 8),
                            child: Icon(
                              Icons.auto_stories_rounded,
                              size: 16,
                              color: AppColors.gold,
                            ),
                          ),
                          Container(width: 30, height: 1.5, color: AppColors.primaryLight),
                        ],
                      ),
                      const SizedBox(height: 24),

                      // Distraction-free lyrics text with readable typography & comfortable line spacing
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

                      // Peaceful spiritual footer note
                      Text(
                        'BetaMezmur • ${hymn.authorOrTradition}',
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
            ),
          ],
        ),
      ),
    );
  }
}
