import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../onboarding/data/auth_demo_provider.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  Future<void> _selectLanguageAndGoToCategories(
    BuildContext context,
    WidgetRef ref,
    AppLanguage language,
  ) async {
    await ref.read(languageProvider.notifier).changeLanguage(language);

    if (context.mounted) {
      context.push('/categories');
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final user = ref.watch(authDemoProvider);
    final userName = user.fullName?.trim() ?? '';

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: Colors.white,
        foregroundColor: AppColors.lightText,
        surfaceTintColor: Colors.transparent,
        elevation: 2,
        centerTitle: false,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
        ),
        title: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: const BoxDecoration(
                color: AppColors.primaryLight,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.auto_stories_rounded,
                size: 21,
                color: AppColors.primary,
              ),
            ),
            const SizedBox(width: 10),
            const Text(
              'BetaMezmur',
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 20,
                color: AppColors.lightText,
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 0),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const SizedBox(height: 12),

              // Welcome message
              Center(
                child: Container(
                  width: 100,
                  height: 100,
                  decoration: BoxDecoration(
                    color: AppColors.primaryLight,
                    shape: BoxShape.circle,
                    boxShadow: [
                      BoxShadow(
                        color: AppColors.primary.withValues(alpha: 0.12),
                        blurRadius: 20,
                        offset: const Offset(0, 6),
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.menu_book_rounded,
                    size: 48,
                    color: AppColors.primary,
                  ),
                ),
              ),

              const SizedBox(height: 24),

              Center(
                child: Text(
                  userName.isNotEmpty
                      ? (isOromo
                            ? 'Baga nagaan dhuftan, $userName!'
                            : 'እንኳን ደህና መጡ፣ $userName!')
                      : (isOromo ? 'Baga nagaan dhuftan!' : 'እንኳን ደህና መጡ!'),
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 23,
                    fontWeight: FontWeight.bold,
                    color: AppColors.lightText,
                  ),
                ),
              ),

              const SizedBox(height: 10),

              Center(
                child: Text(
                  isOromo
                      ? 'Faarfannaa Ortodoksii Tawaahidoo'
                      : 'የኢትዮጵያ ኦርቶዶክስ መዝሙራት',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                    fontSize: 14,
                    color: AppColors.lightSecondaryText,
                    height: 1.5,
                  ),
                ),
              ),

              const SizedBox(height: 38),

              // Language selection heading
              Row(
                children: [
                  const Icon(
                    Icons.translate_rounded,
                    color: AppColors.primary,
                    size: 23,
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      isOromo ? 'Afaan kee filadhu' : 'የመዝሙር ቋንቋ ይምረጡ',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.bold,
                        color: AppColors.lightText,
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 8),

              Text(
                isOromo
                    ? 'Ramaddiiwwan faarfannaa argachuuf afaan filadhu.'
                    : 'የመዝሙር ምድቦችን ለማየት ቋንቋ ይምረጡ።',
                style: const TextStyle(
                  fontSize: 13,
                  color: AppColors.lightSecondaryText,
                  height: 1.5,
                ),
              ),

              const SizedBox(height: 20),

              // Amharic language card
              _buildLanguageCard(
                title: 'አማርኛ',
                subtitle: 'የአማርኛ መዝሙራት',
                icon: Icons.auto_stories_rounded,
                isActive: language == AppLanguage.amharic,
                onTap: () => _selectLanguageAndGoToCategories(
                  context,
                  ref,
                  AppLanguage.amharic,
                ),
              ),

              const SizedBox(height: 16),

              // Afaan Oromoo language card
              _buildLanguageCard(
                title: 'Afaan Oromoo',
                subtitle: 'Faarfannaa Afaan Oromoo',
                icon: Icons.menu_book_rounded,
                isActive: language == AppLanguage.oromo,
                onTap: () => _selectLanguageAndGoToCategories(
                  context,
                  ref,
                  AppLanguage.oromo,
                ),
              ),

              const SizedBox(height: 24),

              // Selected language information
              Center(
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(
                      Icons.check_circle_rounded,
                      color: AppColors.primary,
                      size: 17,
                    ),
                    const SizedBox(width: 6),
                    Text(
                      isOromo
                          ? 'Afaan filatame: Afaan Oromoo'
                          : 'የተመረጠው ቋንቋ፡ አማርኛ',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppColors.lightSecondaryText,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLanguageCard({
    required String title,
    required String subtitle,
    required IconData icon,
    required bool isActive,
    required VoidCallback onTap,
  }) {
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: isActive ? AppColors.primaryLight : Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: isActive ? AppColors.primary : AppColors.lightBorder,
          width: isActive ? 2 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: isActive
                ? AppColors.primary.withValues(alpha: 0.12)
                : Colors.black.withValues(alpha: 0.03),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(20),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                Container(
                  width: 54,
                  height: 54,
                  decoration: BoxDecoration(
                    color: isActive ? Colors.white : AppColors.primaryLight,
                    borderRadius: BorderRadius.circular(15),
                  ),
                  child: Icon(icon, color: AppColors.primary, size: 29),
                ),

                const SizedBox(width: 16),

                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: AppColors.lightText,
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        subtitle,
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.lightSecondaryText,
                        ),
                      ),
                    ],
                  ),
                ),

                Icon(
                  isActive
                      ? Icons.check_circle_rounded
                      : Icons.arrow_forward_ios_rounded,
                  color: AppColors.primary,
                  size: 22,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
