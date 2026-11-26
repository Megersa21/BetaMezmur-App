import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../data/auth_demo_provider.dart';

class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() =>
      _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _fullNameController = TextEditingController();
  final _phoneController = TextEditingController();

  bool _isSubmitting = false;

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  String? _validateFullName(String? value, bool isOromo) {
    if ((value?.trim() ?? '').length < 2) {
      return isOromo ? 'Maqaa guutuu sirrii galchi.' : 'ትክክለኛ ሙሉ ስም ያስገቡ።';
    }
    return null;
  }

  String? _validatePhone(String? value, bool isOromo) {
    final phone = value?.trim() ?? '';

    if (phone.isEmpty) {
      return isOromo
          ? 'Lakkoofsi bilbilaa barbaachisaadha.'
          : 'ስልክ ቁጥር ያስፈልጋል።';
    }

    if (!RegExp(r'^\+?[0-9\s()-]{7,20}$').hasMatch(phone)) {
      return isOromo
          ? 'Lakkoofsa bilbilaa sirrii galchi.'
          : 'ትክክለኛ የስልክ ቁጥር ያስገቡ።';
    }

    return null;
  }

  Future<void> _recoverAccount(bool isOromo) async {
    if (_isSubmitting) return;

    FocusScope.of(context).unfocus();

    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);

    try {
      await ref
          .read(authDemoProvider.notifier)
          .recoverMobileUser(
            fullName: _fullNameController.text.trim(),
            phone: _phoneController.text.trim(),
          );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Herregni kee milkaa’inaan banameera.'
                : 'መለያዎ በተሳካ ሁኔታ ተመልሷል።',
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );

      // Recovery creates an authenticated session.
      context.go('/welcome');
    } catch (_) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Herrega hin argamne. Maqaa fi lakkoofsa bilbilaa kee mirkaneessi.'
                : 'መለያው አልተገኘም። ሙሉ ስምዎንና ስልክ ቁጥርዎን ያረጋግጡ።',
          ),
          backgroundColor: Theme.of(context).colorScheme.error,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isSubmitting = false);
      }
    }
  }

  InputDecoration _decoration({
    required String label,
    required IconData icon,
    required ColorScheme colors,
  }) {
    return InputDecoration(
      labelText: label,
      prefixIcon: Icon(icon),
      filled: true,
      fillColor: colors.surfaceContainerHighest.withValues(alpha: 0.35),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.primary, width: 1.7),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isOromo ? 'Herrega deebisanii argachuu' : 'መለያን መልሶ ማግኘት',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        actions: [
          TextButton.icon(
            onPressed: _isSubmitting
                ? null
                : () {
                    ref
                        .read(languageProvider.notifier)
                        .changeLanguage(
                          isOromo ? AppLanguage.amharic : AppLanguage.oromo,
                        );
                  },
            icon: const Icon(Icons.language_rounded),
            label: Text(isOromo ? 'አማርኛ' : 'Afaan Oromoo'),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(18),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Card(
                elevation: 2,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(24),
                  side: BorderSide(color: colors.outlineVariant),
                ),
                child: Padding(
                  padding: const EdgeInsets.all(22),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Icon(
                          Icons.account_circle_outlined,
                          size: 65,
                          color: colors.primary,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          isOromo ? 'Herrega kee deebifadhu' : 'መለያዎን መልሰው ያግኙ',
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.headlineSmall
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          isOromo
                              ? 'Maqaa guutuu fi lakkoofsa bilbilaa yeroo galmaa’uutti fayyadamte galchi.'
                              : 'ሲመዘገቡ የተጠቀሙትን ሙሉ ስምና ስልክ ቁጥር ያስገቡ።',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: colors.onSurfaceVariant,
                            height: 1.6,
                          ),
                        ),
                        const SizedBox(height: 22),
                        TextFormField(
                          controller: _fullNameController,
                          enabled: !_isSubmitting,
                          textCapitalization: TextCapitalization.words,
                          decoration: _decoration(
                            label: isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም',
                            icon: Icons.person_outline,
                            colors: colors,
                          ),
                          validator: (value) =>
                              _validateFullName(value, isOromo),
                        ),
                        const SizedBox(height: 14),
                        TextFormField(
                          controller: _phoneController,
                          enabled: !_isSubmitting,
                          keyboardType: TextInputType.phone,
                          decoration: _decoration(
                            label: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                            icon: Icons.phone_outlined,
                            colors: colors,
                          ),
                          validator: (value) => _validatePhone(value, isOromo),
                        ),
                        const SizedBox(height: 22),
                        SizedBox(
                          height: 48,
                          child: FilledButton(
                            onPressed: _isSubmitting
                                ? null
                                : () => _recoverAccount(isOromo),
                            child: _isSubmitting
                                ? const SizedBox(
                                    width: 22,
                                    height: 22,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2.4,
                                    ),
                                  )
                                : Text(
                                    isOromo
                                        ? 'Herrega deebifadhu'
                                        : 'መለያዬን መልስ',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextButton(
                          onPressed: _isSubmitting
                              ? null
                              : () => context.go('/register'),
                          child: Text(
                            isOromo
                                ? 'Gara galmee haaraa deebi’i'
                                : 'ወደ አዲስ ምዝገባ ተመለስ',
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
