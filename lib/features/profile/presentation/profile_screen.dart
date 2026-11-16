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
          icon: Icon(Icons.logout_rounded, color: colors.primary, size: 30),
          title: Text(isOromo ? 'Ba’uu barbaaddaa?' : 'ከመለያዎ መውጣት ይፈልጋሉ?'),
          content: Text(
            isOromo
                ? 'Yoo baatan, odeeffannoon galmee kee ni eegama. Deebi’anii seenuu dandeessu.'
                : 'ከወጡ የምዝገባ መረጃዎ አይጠፋም። በኋላ እንደገና መግባት ይችላሉ።',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: Text(isOromo ? 'Dhiisi' : 'ይቅር'),
            ),
            FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: colors.error,
                foregroundColor: colors.onError,
              ),
              onPressed: () => Navigator.pop(dialogContext, true),
              icon: const Icon(Icons.logout_rounded, size: 18),
              label: Text(isOromo ? 'Ba’i' : 'ውጣ'),
            ),
          ],
        );
      },
    );

    if (confirmed != true || !context.mounted) return;

    await ref.read(authDemoProvider.notifier).signOut();

    if (!context.mounted) return;

    context.go('/welcome');
  }

  Future<void> _resetRegistration(
    BuildContext context,
    WidgetRef ref,
    bool isOromo,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        final colors = Theme.of(dialogContext).colorScheme;

        return AlertDialog(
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
              style: FilledButton.styleFrom(backgroundColor: colors.error),
              onPressed: () => Navigator.pop(dialogContext, true),
              child: Text(isOromo ? 'Eeyyee, itti fufi' : 'አዎ፣ ቀጥል'),
            ),
          ],
        );
      },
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
    final colors = Theme.of(context).colorScheme;

    final fullName = (user.fullName?.isNotEmpty ?? false)
        ? user.fullName!
        : (isOromo ? 'Fayyadamaa' : 'ተጠቃሚ');

    final contact = (user.email?.isNotEmpty ?? false)
        ? user.email!
        : (user.phone?.isNotEmpty ?? false)
        ? user.phone!
        : (isOromo ? 'Odeeffannoo quunnamtii hin jiru' : 'የመገኛ መረጃ የለም');

    return Scaffold(
      backgroundColor: colors.surface,
      appBar: AppBar(
        centerTitle: true,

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
        actions: [
          PopupMenuButton<String>(
            tooltip: isOromo ? 'Filannoo dabalataa' : 'ተጨማሪ አማራጮች',
            icon: const Icon(Icons.more_vert_rounded),
            onSelected: (value) {
              if (value == 'signout') {
                _signOut(context, ref, isOromo);
              } else if (value == 'reset') {
                _resetRegistration(context, ref, isOromo);
              }
            },
            itemBuilder: (context) => [
              PopupMenuItem<String>(
                value: 'signout',
                child: Row(
                  children: [
                    const Icon(Icons.logout_rounded, size: 20),
                    const SizedBox(width: 12),
                    Text(isOromo ? 'Ba’i' : 'ከመለያ ውጣ'),
                  ],
                ),
              ),
              const PopupMenuDivider(),
              PopupMenuItem<String>(
                value: 'reset',
                child: Row(
                  children: [
                    const Icon(Icons.restart_alt_rounded, size: 20),
                    const SizedBox(width: 12),
                    Text(
                      isOromo
                          ? 'Galmee haaromsuu (Qormaata)'
                          : 'የምዝገባ ሙከራ ዳግም ማስጀመር',
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 32),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Profile header
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(22),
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
                      child: Icon(
                        Icons.person_rounded,
                        size: 48,
                        color: colors.primary,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    fullName,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.bold,
                      color: colors.onSurface,
                    ),
                  ),
                  const SizedBox(height: 7),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.contact_mail_outlined,
                        size: 16,
                        color: colors.onSurfaceVariant,
                      ),
                      const SizedBox(width: 7),
                      Flexible(
                        child: Text(
                          contact,
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            color: colors.onSurfaceVariant,
                          ),
                        ),
                      ),
                    ],
                  ),

                  // Edit profile button
                  const SizedBox(height: 16),
                  OutlinedButton.icon(
                    onPressed: () {
                      context.push('/edit-profile');
                    },
                    icon: const Icon(Icons.edit_outlined, size: 18),
                    label: Text(
                      isOromo ? 'Odeeffannoo haaromsi' : 'መገለጫን አስተካክል',
                    ),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: colors.primary,
                      side: BorderSide(color: colors.primary),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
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
              decoration: BoxDecoration(
                color: colors.surfaceContainerLow,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: colors.outlineVariant),
              ),
              child: Column(
                children: [
                  _buildInfoTile(
                    context: context,
                    icon: Icons.person_outline_rounded,
                    label: isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም',
                    value: user.fullName ?? '',
                    isLast: user.email == null && user.phone == null,
                  ),
                  if (user.email?.isNotEmpty ?? false)
                    _buildInfoTile(
                      context: context,
                      icon: Icons.email_outlined,
                      label: 'Email',
                      value: user.email!,
                      isLast: user.phone == null || user.phone!.isEmpty,
                    ),
                  if (user.phone?.isNotEmpty ?? false)
                    _buildInfoTile(
                      context: context,
                      icon: Icons.phone_outlined,
                      label: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                      value: user.phone!,
                      isLast: true,
                    ),
                ],
              ),
            ),

            const SizedBox(height: 24),

            // Account information note
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: colors.primaryContainer.withValues(alpha: 0.45),
                borderRadius: BorderRadius.circular(18),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.info_outline_rounded, color: colors.primary),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      isOromo
                          ? 'Odeeffannoon galmee kee asitti argamuu danda’a.'
                          : 'የምዝገባ መረጃዎን እዚህ ማየት ይችላሉ።',
                      style: TextStyle(
                        fontSize: 13,
                        height: 1.5,
                        color: colors.onSurface,
                      ),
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

  Widget _buildInfoTile({
    required BuildContext context,
    required IconData icon,
    required String label,
    required String value,
    required bool isLast,
  }) {
    final colors = Theme.of(context).colorScheme;

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 17, vertical: 16),
          child: Row(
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
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        fontSize: 12,
                        color: colors.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      value.isNotEmpty ? value : '—',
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
          ),
        ),
        if (!isLast)
          Divider(height: 1, indent: 72, color: colors.outlineVariant),
      ],
    );
  }
}
