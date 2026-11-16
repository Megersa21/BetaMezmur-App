import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';

class AboutScreen extends ConsumerWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final isAmharic = language == AppLanguage.amharic;

    final textColor = Theme.of(context).colorScheme.onSurface;
    final secondaryTextColor =
        Theme.of(context).textTheme.bodyMedium?.color ?? textColor;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isOromo
              ? 'Waa\'ee BetaMezmur'
              : isAmharic
              ? 'ስለ BetaMezmur'
              : 'About BetaMezmur',
        ),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(22),
        children: [
          const SizedBox(height: 24),
          Center(
            child: Container(
              width: 112,
              height: 112,
              decoration: const BoxDecoration(
                color: AppColors.primaryLight,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.auto_stories_rounded,
                color: AppColors.primary,
                size: 58,
              ),
            ),
          ),
          const SizedBox(height: 20),
          Center(
            child: Text(
              'BetaMezmur',
              style: TextStyle(
                fontSize: 27,
                fontWeight: FontWeight.bold,
                color: textColor,
              ),
            ),
          ),
          const SizedBox(height: 8),
          Center(
            child: Text(
              isOromo
                  ? 'Appii faarfannaa dubbisuuf'
                  : isAmharic
                  ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ መዝሙሮች'
                  : 'Ethiopian Orthodox Tewahedo Hymns',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14, color: secondaryTextColor),
            ),
          ),
          const SizedBox(height: 30),
          _informationCard(
            context: context,
            icon: Icons.info_outline_rounded,
            title: isOromo
                ? 'Waa\'ee App'
                : isAmharic
                ? 'ስለ መተግበሪያው'
                : 'About the App',
            description: isOromo
                ? 'BetaMezmur faarfannaa Ortodoksii Tawaahidoo Afaan Amaaraa fi Afaan Oromoo keessatti dubbisuuf kan gargaaru dha.'
                : isAmharic
                ? 'BetaMezmur የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ መዝሙሮችን በአማርኛ እና በአፋን ኦሮሞ ለማንበብ እና ለማጥናት የተዘጋጀ መተግበሪያ ነው።'
                : 'BetaMezmur is designed to help users read and explore Ethiopian Orthodox Tewahedo hymns in Amharic and Afaan Oromoo.',
          ),
          _informationCard(
            context: context,
            icon: Icons.language_rounded,
            title: isOromo
                ? 'Afaanota'
                : isAmharic
                ? 'የሚደገፉ ቋንቋዎች'
                : 'Supported Languages',
            description: 'አማርኛ  •  Afaan Oromoo',
          ),
          _informationCard(
            context: context,
            icon: Icons.menu_book_rounded,
            title: isOromo
                ? 'Kaayyoo'
                : isAmharic
                ? 'ዓላማችን'
                : 'Our Purpose',
            description: isOromo
                ? 'Faarfannaa salphaatti argachuu fi dubbisuu.'
                : isAmharic
                ? 'መዝሙሮችን በቀላሉ ማግኘት እና ማንበብን ማስቻል።'
                : 'Making hymn reading simple, accessible, and convenient.',
          ),
          _informationCard(
            context: context,
            icon: Icons.verified_outlined,
            title: isOromo
                ? 'Gosa App'
                : isAmharic
                ? 'የመተግበሪያ ስሪት'
                : 'App Version',
            description: 'Version 1.0.0',
          ),
          const SizedBox(height: 24),
          Center(
            child: Text(
              '© 2026 BetaMezmur',
              style: TextStyle(color: secondaryTextColor, fontSize: 12),
            ),
          ),
          const SizedBox(height: 8),
          Center(
            child: Text(
              isOromo
                  ? 'Faarfannaa dubbisuu keetiif galatoomi.'
                  : isAmharic
                  ? 'BetaMezmur ስለሚጠቀሙ እናመሰግናለን።'
                  : 'Thank you for using BetaMezmur.',
              style: TextStyle(color: secondaryTextColor, fontSize: 12),
            ),
          ),
        ],
      ),
    );
  }

  Widget _informationCard({
    required BuildContext context,
    required IconData icon,
    required String title,
    required String description,
  }) {
    final textColor = Theme.of(context).colorScheme.onSurface;
    final secondaryTextColor =
        Theme.of(context).textTheme.bodyMedium?.color ?? textColor;

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(width: 2),
            Icon(icon, color: AppColors.primary, size: 25),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      color: textColor,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    description,
                    style: TextStyle(
                      fontSize: 13,
                      height: 1.5,
                      color: secondaryTextColor,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
