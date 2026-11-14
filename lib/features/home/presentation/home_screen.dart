import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../mezmur/domain/mock_hymns_data.dart';
import '../../onboarding/data/auth_demo_provider.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  void _selectLanguageAndGoToCategories(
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
    final isRegistered = user.isRegistered;
    final userName = user.fullName ?? '';

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: const BoxDecoration(
                color: AppColors.primaryLight,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.auto_stories_rounded,
                size: 20,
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
        actions: [
          // Registration / Profile action in AppBar
          IconButton(
            tooltip: isRegistered
                ? (isOromo ? 'Eenyummaa' : 'መለያ')
                : (isOromo ? 'Galmaa\'i' : 'ይመዝገቡ'),
            onPressed: () => context.push('/register'),
            icon: Container(
              padding: const EdgeInsets.all(6),
              decoration: BoxDecoration(
                color: isRegistered ? AppColors.primaryLight : Colors.white,
                shape: BoxShape.circle,
                border: Border.all(
                  color: isRegistered ? AppColors.primary : AppColors.lightBorder,
                ),
              ),
              child: Icon(
                isRegistered ? Icons.person_rounded : Icons.person_add_outlined,
                size: 20,
                color: AppColors.primary,
              ),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 0),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // 1. One-Time Registration Card / Status Card
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: isRegistered ? AppColors.primary : AppColors.lightBorder,
                    width: isRegistered ? 1.5 : 1,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: isRegistered
                          ? AppColors.primary.withValues(alpha: 0.08)
                          : Colors.black.withValues(alpha: 0.03),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    Container(
                      width: 50,
                      height: 50,
                      decoration: BoxDecoration(
                        color: isRegistered
                            ? AppColors.primaryLight
                            : const Color(0xFFF0EBF8),
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        isRegistered
                            ? Icons.verified_user_rounded
                            : Icons.app_registration_rounded,
                        color: AppColors.primary,
                        size: 26,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            isRegistered
                                ? (isOromo
                                    ? 'Meeshaa Galmaa\'e: $userName'
                                    : 'የተመዘገበ መሣሪያ፡ $userName')
                                : (isOromo
                                    ? 'Galmee Meeshaa (Al Tokko)'
                                    : 'የመሣሪያ ምዝገባ (አንድ ጊዜ)'),
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.bold,
                              color: AppColors.lightText,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            isRegistered
                                ? (isOromo
                                    ? 'Meeshaan kee milkaa\'inaan galmaa\'eera'
                                    : 'ይህ መሣሪያ በተሳካ ሁኔታ ተመዝግቧል')
                                : (isOromo
                                    ? 'Faarfannaa guutuu argachuuf al tokko galmaa\'aa'
                                    : 'መዝሙራትን በተሟላ ሁኔታ ለማግኘት ይመዝገቡ'),
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.lightSecondaryText,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 8),
                    FilledButton(
                      onPressed: () => context.push('/register'),
                      style: FilledButton.styleFrom(
                        backgroundColor: isRegistered
                            ? AppColors.primaryLight
                            : AppColors.primary,
                        foregroundColor: isRegistered
                            ? AppColors.primaryDark
                            : Colors.white,
                        padding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 10,
                        ),
                        minimumSize: Size.zero,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                      child: Text(
                        isRegistered
                            ? (isOromo ? 'Ilaali' : 'ይመልከቱ')
                            : (isOromo ? 'Galmaa\'i' : 'ይመዝገቡ'),
                        style: const TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // 2. Language Selector Header & Instruction
              Row(
                children: [
                  const Icon(
                    Icons.translate_rounded,
                    color: AppColors.primary,
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    isOromo
                        ? 'Afaan Filachuun Ramaddiiwwan Seenaa'
                        : 'ቋንቋ ይምረጡና ወደ ምድቦች ይግቡ',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppColors.lightText,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),

              // Language Selector Buttons (Amharic & Afaan Oromoo)
              Row(
                children: [
                  // Button 1: አማርኛ (Amharic)
                  Expanded(
                    child: _buildLanguageCardButton(
                      context: context,
                      title: 'አማርኛ',
                      subtitle: 'Amharic Categories',
                      description: 'የአማርኛ መዝሙር ምድቦች',
                      icon: Icons.auto_stories_rounded,
                      isActive: language == AppLanguage.amharic,
                      onTap: () => _selectLanguageAndGoToCategories(
                        context,
                        ref,
                        AppLanguage.amharic,
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  // Button 2: Afaan Oromoo
                  Expanded(
                    child: _buildLanguageCardButton(
                      context: context,
                      title: 'Afaan Oromoo',
                      subtitle: 'Oromo Categories',
                      description: 'Ramaddii Faarfannaa',
                      icon: Icons.menu_book_rounded,
                      isActive: language == AppLanguage.oromo,
                      onTap: () => _selectLanguageAndGoToCategories(
                        context,
                        ref,
                        AppLanguage.oromo,
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 28),

              // 3. Categories Quick Overview Header
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    isOromo ? 'Ramaddiiwwan Hundaa' : 'ሁሉም የመዝሙር ምድቦች',
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.bold,
                      color: AppColors.lightText,
                    ),
                  ),
                  TextButton.icon(
                    onPressed: () => context.push('/categories'),
                    icon: const Icon(Icons.arrow_forward_rounded, size: 16),
                    label: Text(
                      isOromo ? 'Hundaa Ilaali' : 'ሁሉንም እይ',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        color: AppColors.primaryDark,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),

              // Categories List Cards
              ListView.separated(
                physics: const NeverScrollableScrollPhysics(),
                shrinkWrap: true,
                itemCount: MockHymnsData.categories.length,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) {
                  final cat = MockHymnsData.categories[index];
                  final name = isOromo ? cat.oromoName : cat.amharicName;
                  final desc = isOromo ? cat.oromoDescription : cat.amharicDescription;
                  final hymnsInCategory = MockHymnsData.getHymnsForCategory(cat.id);

                  return Container(
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.03),
                          blurRadius: 10,
                          offset: const Offset(0, 3),
                        ),
                      ],
                    ),
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(18),
                        onTap: () {
                          context.push('/categories/${cat.id}');
                        },
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Row(
                            children: [
                              Container(
                                width: 56,
                                height: 56,
                                decoration: BoxDecoration(
                                  color: cat.accentColor.withValues(alpha: 0.12),
                                  borderRadius: BorderRadius.circular(14),
                                ),
                                child: Center(
                                  child: Icon(
                                    cat.icon,
                                    color: cat.accentColor,
                                    size: 28,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      name,
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                        color: AppColors.lightText,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      desc,
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.lightSecondaryText,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      isOromo
                                          ? '${hymnsInCategory.length} Faarfannaa'
                                          : '${hymnsInCategory.length} መዝሙራት',
                                      style: const TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                        color: AppColors.primary,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const Icon(
                                Icons.chevron_right_rounded,
                                color: AppColors.primary,
                                size: 24,
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                },
              ),

              const SizedBox(height: 16),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLanguageCardButton({
    required BuildContext context,
    required String title,
    required String subtitle,
    required String description,
    required IconData icon,
    required bool isActive,
    required VoidCallback onTap,
  }) {
    return Container(
      decoration: BoxDecoration(
        color: isActive ? AppColors.primaryLight : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isActive ? AppColors.primary : AppColors.lightBorder,
          width: isActive ? 2 : 1,
        ),
        boxShadow: [
          BoxShadow(
            color: isActive
                ? AppColors.primary.withValues(alpha: 0.15)
                : Colors.black.withValues(alpha: 0.03),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: isActive ? Colors.white : AppColors.primaryLight,
                        shape: BoxShape.circle,
                      ),
                      child: Icon(
                        icon,
                        color: AppColors.primary,
                        size: 22,
                      ),
                    ),
                    const Icon(
                      Icons.arrow_forward_rounded,
                      color: AppColors.primary,
                      size: 20,
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: AppColors.lightText,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  description,
                  style: const TextStyle(
                    fontSize: 11,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
