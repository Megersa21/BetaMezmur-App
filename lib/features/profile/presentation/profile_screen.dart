import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../onboarding/data/auth_demo_provider.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  Future<void> _signOut(
    BuildContext context,
    WidgetRef ref,
    bool isOromo,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        final colors = Theme.of(dialogContext).colorScheme;

        return AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          title: Text(isOromo ? 'App keessaa ba’i?' : 'ከመተግበሪያው ይውጡ?'),
          content: Text(
            isOromo
                ? 'Akkaawuntii kee keessaa ba’uu barbaaddaa? Odeeffannoon galmee kee ni tura.'
                : 'ከመለያዎ መውጣት ይፈልጋሉ? የምዝገባ መረጃዎ ይጠበቃል።',
            style: TextStyle(height: 1.6, color: colors.onSurfaceVariant),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: Text(isOromo ? 'Dhiisi' : 'ይቅር'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              style: FilledButton.styleFrom(
                backgroundColor: colors.error,
                foregroundColor: colors.onError,
              ),
              child: Text(isOromo ? 'Ba’i' : 'ውጣ'),
            ),
          ],
        );
      },
    );

    if (confirmed != true || !context.mounted) return;

    try {
      await ref.read(authDemoProvider.notifier).logout();
    } catch (_) {
      // The provider clears the local session even if the server
      // cannot be reached during logout.
    }

    if (!context.mounted) return;

    context.go('/login');
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final user = ref.watch(authDemoProvider);
    final colors = Theme.of(context).colorScheme;

    final fullName = user.fullName?.trim().isNotEmpty == true
        ? user.fullName!.trim()
        : (isOromo ? 'Fayyadamaa' : 'ተጠቃሚ');

    final phone = user.phoneNumber?.trim().isNotEmpty == true
        ? user.phoneNumber!.trim()
        : '—';

    final email = user.email?.trim().isNotEmpty == true
        ? user.email!.trim()
        : (isOromo ? 'Hin galmoofne' : 'አልተጨመረም');

    final initial = fullName.isNotEmpty
        ? fullName.characters.first.toUpperCase()
        : '?';

    return Scaffold(
      backgroundColor: colors.surface,
      appBar: AppBar(
        centerTitle: true,
        backgroundColor: colors.primary,
        foregroundColor: colors.onPrimary,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(26)),
        ),
        leading: IconButton(
          tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go('/home');
            }
          },
        ),
        title: Text(
          isOromo ? 'Piroofaayilii' : 'መገለጫዬ',
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 32),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Profile header
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: colors.outlineVariant),
              ),
              child: Column(
                children: [
                  Container(
                    padding: const EdgeInsets.all(5),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: colors.primary.withValues(alpha: 0.35),
                        width: 2,
                      ),
                    ),
                    child: CircleAvatar(
                      radius: 43,
                      backgroundColor: colors.primaryContainer,
                      child: Text(
                        initial,
                        style: TextStyle(
                          fontSize: 35,
                          fontWeight: FontWeight.bold,
                          color: colors.primary,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    fullName,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.bold,
                      color: colors.onSurface,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 15,
                      vertical: 9,
                    ),
                    decoration: BoxDecoration(
                      color: user.isSignedIn
                          ? colors.primaryContainer
                          : colors.errorContainer,
                      borderRadius: BorderRadius.circular(30),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          user.isSignedIn
                              ? Icons.verified_rounded
                              : Icons.lock_outline_rounded,
                          size: 17,
                          color: user.isSignedIn
                              ? colors.primary
                              : colors.error,
                        ),
                        const SizedBox(width: 7),
                        Text(
                          user.isSignedIn
                              ? (isOromo ? 'Galmee baname' : 'መለያው ክፍት ነው')
                              : (isOromo ? 'Galmee cufame' : 'መለያው ተዘግቷል'),
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            color: user.isSignedIn
                                ? colors.primary
                                : colors.error,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),
                  SizedBox(
                    width: double.infinity,
                    height: 49,
                    child: FilledButton.icon(
                      onPressed: () => context.push('/edit-profile'),
                      icon: const Icon(Icons.edit_outlined, size: 19),
                      label: Text(
                        isOromo ? 'Piroofaayilii haaromsi' : 'መገለጫ አዘምን',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      style: FilledButton.styleFrom(
                        backgroundColor: colors.primary,
                        foregroundColor: colors.onPrimary,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 30),

            // Personal information
            Text(
              isOromo ? 'Odeeffannoo dhuunfaa' : 'የግል መረጃ',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.bold,
                color: colors.onSurface,
              ),
            ),
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: colors.outlineVariant),
              ),
              child: Column(
                children: [
                  _buildInfoRow(
                    colors: colors,
                    icon: Icons.person_outline_rounded,
                    title: isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም',
                    value: fullName,
                  ),
                  Divider(height: 26, color: colors.outlineVariant),
                  _buildInfoRow(
                    colors: colors,
                    icon: Icons.phone_outlined,
                    title: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                    value: phone,
                  ),
                  Divider(height: 26, color: colors.outlineVariant),
                  _buildInfoRow(
                    colors: colors,
                    icon: Icons.email_outlined,
                    title: isOromo ? 'Email' : 'ኢሜይል',
                    value: email,
                  ),
                ],
              ),
            ),

            const SizedBox(height: 28),

            // Privacy and account information
            Text(
              isOromo ? 'Iccitii fi nageenya' : 'ግላዊነት እና ደህንነት',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.bold,
                color: colors.onSurface,
              ),
            ),
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: colors.outlineVariant),
              ),
              child: Column(
                children: [
                  _buildPrivacyItem(
                    colors: colors,
                    icon: Icons.lock_outline_rounded,
                    description: isOromo
                        ? 'Odeeffannoon akkaawuntii kee eegumsa barbaachisaa qaba.'
                        : 'የመለያዎ መረጃ ተገቢው ጥበቃ ይደረግለታል።',
                  ),
                  const SizedBox(height: 18),
                  _buildPrivacyItem(
                    colors: colors,
                    icon: Icons.devices_rounded,
                    description: isOromo
                        ? 'Yoo appii kana meeshaa biraa irratti fayyadamte, akkaawuntii kee keessa seeni.'
                        : 'መተግበሪያውን በሌላ መሣሪያ ሲጠቀሙ ወደ መለያዎ ይግቡ።',
                  ),
                  const SizedBox(height: 18),
                  _buildPrivacyItem(
                    colors: colors,
                    icon: Icons.email_outlined,
                    description: isOromo
                        ? 'Email galchuun dirqama miti.'
                        : 'ኢሜይል ማስገባት አማራጭ ነው።',
                  ),
                ],
              ),
            ),

            const SizedBox(height: 30),

            // Sign out
            SizedBox(
              width: double.infinity,
              height: 52,
              child: OutlinedButton.icon(
                onPressed: () => _signOut(context, ref, isOromo),
                icon: const Icon(Icons.logout_rounded),
                label: Text(
                  isOromo ? 'Akkaawuntii keessaa ba’i' : 'ከመለያ ውጣ',
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                  ),
                ),
                style: OutlinedButton.styleFrom(
                  foregroundColor: colors.error,
                  side: BorderSide(color: colors.error.withValues(alpha: 0.6)),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(15),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow({
    required ColorScheme colors,
    required IconData icon,
    required String title,
    required String value,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        Container(
          width: 43,
          height: 43,
          decoration: BoxDecoration(
            color: colors.primaryContainer,
            borderRadius: BorderRadius.circular(13),
          ),
          child: Icon(icon, color: colors.primary, size: 22),
        ),
        const SizedBox(width: 13),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: TextStyle(fontSize: 12, color: colors.onSurfaceVariant),
              ),
              const SizedBox(height: 5),
              Text(
                value,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w600,
                  color: colors.onSurface,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPrivacyItem({
    required ColorScheme colors,
    required IconData icon,
    required String description,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: colors.primaryContainer,
            borderRadius: BorderRadius.circular(13),
          ),
          child: Icon(icon, color: colors.primary, size: 21),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.only(top: 3),
            child: Text(
              description,
              style: TextStyle(
                fontSize: 13,
                height: 1.6,
                color: colors.onSurface,
              ),
            ),
          ),
        ),
      ],
    );
  }
}
