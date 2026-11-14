import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../domain/mock_hymns_data.dart';

class HymnReaderScreen extends ConsumerStatefulWidget {
  final String hymnId;

  const HymnReaderScreen({super.key, required this.hymnId});

  @override
  ConsumerState<HymnReaderScreen> createState() => _HymnReaderScreenState();
}

class _HymnReaderScreenState extends ConsumerState<HymnReaderScreen> {
  double _fontSize = 17.0;
  static const double _minFontSize = 14.0;
  static const double _maxFontSize = 26.0;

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

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final hymn = MockHymnsData.getHymn(widget.hymnId);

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

    final title = isOromo ? hymn.oromoTitle : hymn.amharicTitle;
    final lyrics = isOromo ? hymn.oromoLyrics : hymn.amharicLyrics;
    final category = MockHymnsData.getCategory(hymn.categoryId);
    final categoryName = category != null
        ? (isOromo ? category.oromoName : category.amharicName)
        : '';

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
          // Copy action
          IconButton(
            icon: const Icon(Icons.copy_rounded, size: 20),
            tooltip: isOromo ? 'Garagalchi' : 'ገልብጥ',
            onPressed: () => _copyLyrics(title, lyrics, isOromo),
          ),
          // Share action
          IconButton(
            icon: const Icon(Icons.share_outlined, size: 20),
            tooltip: isOromo ? 'Qoodi' : 'አጋራ',
            onPressed: () => _shareLyrics(title, lyrics),
          ),
          const SizedBox(width: 4),
        ],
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
                      // Hymn Number Badge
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
                          height: 1.85, // Generous line height for Ge'ez & Latin readability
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
