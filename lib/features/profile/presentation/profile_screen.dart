import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
import '../../onboarding/data/auth_demo_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  Future<void> _resetRegistration(
    BuildContext context,
    WidgetRef ref,
    bool isOromo,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(isOromo ? 'Galmee haaromsuu?' : 'ምዝገባን ዳግም ማስጀመር?'),
        content: Text(
          isOromo
              ? 'Odeeffannoon galmee yeroo ammaa ni haqama. Itti fuufuu barbaaddaa?'
              : 'የአሁኑ የምዝገባ መረጃ ይጠፋል። መቀጠል ይፈልጋሉ?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: Text(isOromo ? 'Dhiisi' : 'ተወው'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(isOromo ? 'Eeyyee' : 'አዎ፣ ቀጥል'),
          ),
        ],
      ),
    );

    if (confirmed != true || !context.mounted) return;

    await ref.read(authDemoProvider.notifier).resetToFirstTimeUser();

    if (!context.mounted) return;

    context.go('/register');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final user = ref.watch(authDemoProvider);

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        backgroundColor: AppColors.lightBackground,
        elevation: 0,
        title: Text(
          isOromo ? 'Piroofaayilii' : 'መገለጫዬ',
          style: const TextStyle(
            color: AppColors.lightText,
            fontSize: 20,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(22),
        child: Column(
          children: [
            const SizedBox(height: 20),
            CircleAvatar(
              radius: 48,
              backgroundColor: AppColors.primaryLight,
              child: const Icon(
                Icons.person_rounded,
                size: 55,
                color: AppColors.primary,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              (user.fullName?.isNotEmpty ?? false)
                  ? user.fullName!
                  : (isOromo ? 'Fayyadamaa' : 'ተጠቃሚ'),
              textAlign: TextAlign.center,
              style: const TextStyle(
                fontSize: 21,
                fontWeight: FontWeight.bold,
                color: AppColors.lightText,
              ),
            ),
            const SizedBox(height: 30),
            _buildInfoCard(
              icon: Icons.person_outline_rounded,
              label: isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም',
              value: user.fullName ?? '',
            ),
            const SizedBox(height: 14),
            if (user.email != null && user.email!.isNotEmpty)
              _buildInfoCard(
                icon: Icons.email_outlined,
                label: 'Email',
                value: user.email!,
              ),
            if (user.phone != null && user.phone!.isNotEmpty) ...[
              const SizedBox(height: 14),
              _buildInfoCard(
                icon: Icons.phone_outlined,
                label: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                value: user.phone!,
              ),
            ],
            const SizedBox(height: 36),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: () => _resetRegistration(context, ref, isOromo),
                icon: const Icon(Icons.restart_alt_rounded),
                label: Text(
                  isOromo
                      ? 'Galmee haaromsuu (Qormaata)'
                      : 'የምዝገባ ሙከራ ዳግም ማስጀመር',
                ),
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppColors.error,
                  side: const BorderSide(color: AppColors.error),
                ),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 3),
    );
  }

  Widget _buildInfoCard({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.03),
            blurRadius: 8,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Row(
        children: [
          Icon(icon, color: AppColors.primary, size: 24),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.lightSecondaryText,
                  ),
                ),
                const SizedBox(height: 5),
                Text(
                  value.isNotEmpty ? value : '—',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                    color: AppColors.lightText,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
