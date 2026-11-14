import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';

class LanguageSelectionScreen extends ConsumerStatefulWidget {
  const LanguageSelectionScreen({super.key});

  @override
  ConsumerState<LanguageSelectionScreen> createState() =>
      _LanguageSelectionScreenState();
}

class _LanguageSelectionScreenState
    extends ConsumerState<LanguageSelectionScreen> {
  AppLanguage? _selected;

  @override
  void initState() {
    super.initState();
    // Default to the currently saved language
    _selected = ref.read(languageProvider);
  }

  void _onConfirmLanguage() async {
    final language = _selected ?? AppLanguage.amharic;
    await ref.read(languageProvider.notifier).changeLanguage(language);

    if (mounted) {
      context.go('/home');
    }
  }

  @override
  Widget build(BuildContext context) {
    final currentLang = _selected ?? ref.watch(languageProvider);
    final isOromo = currentLang == AppLanguage.oromo;

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        title: Text(
          isOromo ? 'Afaan Filadhu' : 'ቋንቋ ይምረጡ',
          style: const TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: AppColors.lightText,
          ),
        ),
      ),
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: 12),
                  // Subtitle instruction
                  Text(
                    isOromo
                        ? 'Faarfannaawwan dubbisuuf afaan barbaaddu filadhu'
                        : 'መዝሙራትን ለማንበብ የሚፈልጉትን ቋንቋ ይምረጡ',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 15,
                      color: AppColors.lightSecondaryText,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 32),

                  // Option 1: Amharic Card
                  _buildLanguageCard(
                    language: AppLanguage.amharic,
                    title: 'አማርኛ',
                    subtitle: 'Amharic',
                    description: 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ መዝሙራት',
                    isSelected: currentLang == AppLanguage.amharic,
                    icon: Icons.auto_stories_rounded,
                  ),
                  const SizedBox(height: 18),

                  // Option 2: Afaan Oromoo Card
                  _buildLanguageCard(
                    language: AppLanguage.oromo,
                    title: 'Afaan Oromoo',
                    subtitle: 'Oromo',
                    description: 'Faarfannaawwan Ortodoksii Tawaahidoo',
                    isSelected: currentLang == AppLanguage.oromo,
                    icon: Icons.menu_book_rounded,
                  ),

                  const Spacer(),

                  // Helper note
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(
                        Icons.settings_suggest_outlined,
                        size: 16,
                        color: AppColors.lightSecondaryText,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        isOromo
                            ? 'Afaan boodas jijjiiruu dandeessu'
                            : 'ቋንቋውን በኋላ በማንኛውም ጊዜ መቀየር ይችላሉ',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.lightSecondaryText,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 14),

                  // Confirm button
                  FilledButton(
                    onPressed: _onConfirmLanguage,
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.primary,
                      minimumSize: const Size(double.infinity, 56),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                      ),
                      elevation: 1,
                    ),
                    child: Text(
                      isOromo ? 'Itti Fufi' : 'ቀጥል',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLanguageCard({
    required AppLanguage language,
    required String title,
    required String subtitle,
    required String description,
    required bool isSelected,
    required IconData icon,
  }) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 220),
      curve: Curves.easeInOut,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isSelected ? AppColors.primary : AppColors.lightBorder,
          width: isSelected ? 2.5 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: isSelected
                ? AppColors.primary.withValues(alpha: 0.15)
                : Colors.black.withValues(alpha: 0.03),
            blurRadius: isSelected ? 16 : 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: () {
            setState(() {
              _selected = language;
            });
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 18),
            child: Row(
              children: [
                // Icon circle
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(
                    color: isSelected
                        ? AppColors.primaryLight
                        : AppColors.lightBackground,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    icon,
                    color: isSelected
                        ? AppColors.primary
                        : AppColors.lightSecondaryText,
                    size: 26,
                  ),
                ),
                const SizedBox(width: 16),

                // Title & Description
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            title,
                            style: TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.bold,
                              color: isSelected
                                  ? AppColors.primaryDark
                                  : AppColors.lightText,
                            ),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '($subtitle)',
                            style: const TextStyle(
                              fontSize: 13,
                              color: AppColors.lightSecondaryText,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        description,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.lightSecondaryText,
                        ),
                      ),
                    ],
                  ),
                ),

                // Radio Indicator
                Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: isSelected ? AppColors.primary : AppColors.lightBorder,
                      width: 2,
                    ),
                    color: isSelected ? AppColors.primary : Colors.transparent,
                  ),
                  child: isSelected
                      ? const Icon(
                          Icons.check_rounded,
                          size: 16,
                          color: Colors.white,
                        )
                      : null,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
