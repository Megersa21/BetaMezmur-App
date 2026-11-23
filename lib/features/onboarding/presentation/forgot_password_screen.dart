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
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _isSubmitting = false;
  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  String? _validateFullName(String? value, bool isOromo) {
    final name = value?.trim() ?? '';

    if (name.length < 2) {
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

  String? _validatePassword(String? value, bool isOromo) {
    if (value == null || value.length < 8) {
      return isOromo
          ? 'Jecha iccitii yoo xiqqaate arfan lama qabaachuu qaba.'
          : 'የይለፍ ቃል ቢያንስ 8 ቁምፊዎች ሊኖሩት ይገባል።';
    }

    return null;
  }

  String? _validateConfirmation(String? value, bool isOromo) {
    if (value != _passwordController.text) {
      return isOromo ? 'Jecha iccitiiwwan wal hin siman.' : 'የይለፍ ቃሎቹ አይዛመዱም።';
    }

    return null;
  }

  Future<void> _resetPassword(bool isOromo) async {
    if (_isSubmitting) return;

    FocusScope.of(context).unfocus();

    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSubmitting = true);

    try {
      await ref
          .read(authDemoProvider.notifier)
          .resetMobileUserPassword(
            fullName: _fullNameController.text.trim(),
            phone: _phoneController.text.trim(),
            newPassword: _passwordController.text,
          );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Jecha iccitii milkaa’inaan jijjiirame. Maaloo seeni.'
                : 'የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀይሯል። እባክዎ ይግቡ።',
          ),
          behavior: SnackBarBehavior.floating,
        ),
      );

      context.go('/login');
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(error.toString().replaceFirst('Exception: ', '')),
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
    Widget? suffixIcon,
  }) {
    return InputDecoration(
      labelText: label,
      prefixIcon: Icon(icon),
      suffixIcon: suffixIcon,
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
          isOromo ? 'Jecha iccitii jijjiiri' : 'የይለፍ ቃል ይቀይሩ',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        actions: [
          TextButton.icon(
            onPressed: () {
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
                          Icons.lock_reset_rounded,
                          size: 65,
                          color: colors.primary,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          isOromo
                              ? 'Jecha iccitii haaraa uumi'
                              : 'አዲስ የይለፍ ቃል ይፍጠሩ',
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.headlineSmall
                              ?.copyWith(fontWeight: FontWeight.bold),
                        ),
                        const SizedBox(height: 10),
                        Text(
                          isOromo
                              ? 'Maqaa fi lakkoofsa bilbilaa herrega kee irratti galmaa’e galchi.'
                              : 'በመለያዎ ላይ የተመዘገበውን ሙሉ ስምና ስልክ ቁጥር ያስገቡ።',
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
                        const SizedBox(height: 14),

                        TextFormField(
                          controller: _passwordController,
                          enabled: !_isSubmitting,
                          obscureText: _obscurePassword,
                          decoration: _decoration(
                            label: isOromo
                                ? 'Jecha iccitii haaraa'
                                : 'አዲስ የይለፍ ቃል',
                            icon: Icons.lock_outline,
                            colors: colors,
                            suffixIcon: IconButton(
                              onPressed: () {
                                setState(() {
                                  _obscurePassword = !_obscurePassword;
                                });
                              },
                              icon: Icon(
                                _obscurePassword
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                              ),
                            ),
                          ),
                          validator: (value) =>
                              _validatePassword(value, isOromo),
                        ),
                        const SizedBox(height: 14),

                        TextFormField(
                          controller: _confirmPasswordController,
                          enabled: !_isSubmitting,
                          obscureText: _obscureConfirmPassword,
                          decoration: _decoration(
                            label: isOromo
                                ? 'Jecha iccitii irra deebi’i'
                                : 'የይለፍ ቃል ያረጋግጡ',
                            icon: Icons.lock_person_outlined,
                            colors: colors,
                            suffixIcon: IconButton(
                              onPressed: () {
                                setState(() {
                                  _obscureConfirmPassword =
                                      !_obscureConfirmPassword;
                                });
                              },
                              icon: Icon(
                                _obscureConfirmPassword
                                    ? Icons.visibility_outlined
                                    : Icons.visibility_off_outlined,
                              ),
                            ),
                          ),
                          validator: (value) =>
                              _validateConfirmation(value, isOromo),
                        ),
                        const SizedBox(height: 22),

                        SizedBox(
                          height: 48,
                          child: FilledButton(
                            onPressed: _isSubmitting
                                ? null
                                : () => _resetPassword(isOromo),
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
                                        ? 'Jecha iccitii jijjiiri'
                                        : 'የይለፍ ቃል ቀይር',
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
                              : () => context.go('/login'),
                          child: Text(
                            isOromo
                                ? 'Gara seensaatti deebi’i'
                                : 'ወደ መግቢያ ተመለስ',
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
