import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../onboarding/data/auth_demo_provider.dart';

class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();

  late final TextEditingController _fullNameController;
  late final TextEditingController _phoneController;
  late final TextEditingController _emailController;

  bool _isSaving = false;

  @override
  void initState() {
    super.initState();

    final user = ref.read(authDemoProvider);

    _fullNameController = TextEditingController(text: user.fullName ?? '');

    _phoneController = TextEditingController(text: user.phoneNumber ?? '');

    _emailController = TextEditingController(text: user.email ?? '');
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => _isSaving = true);

    try {
      await ref
          .read(authDemoProvider.notifier)
          .updateMobileUserProfile(
            fullName: _fullNameController.text.trim(),
            phone: _phoneController.text.trim(),
            email: _emailController.text.trim().isEmpty
                ? null
                : _emailController.text.trim(),
          );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            ref.read(languageProvider) == AppLanguage.oromo
                ? 'Odeeffannoon kee milkaa’inaan haaromfameera.'
                : 'የመገለጫ መረጃዎ በተሳካ ሁኔታ ተዘምኗል።',
          ),
          backgroundColor: Colors.green,
          behavior: SnackBarBehavior.floating,
        ),
      );

      if (context.canPop()) {
        context.pop();
      } else {
        context.go('/profile');
      }
    } catch (error) {
      if (!mounted) return;

      final message = error.toString().replaceFirst('Exception: ', '');

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: Colors.red.shade700,
          behavior: SnackBarBehavior.floating,
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isSaving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      backgroundColor: colors.surface,
      appBar: AppBar(
        backgroundColor: colors.primary,
        foregroundColor: colors.onPrimary,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(26)),
        ),
        leading: IconButton(
          tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: _isSaving
              ? null
              : () {
                  if (context.canPop()) {
                    context.pop();
                  } else {
                    context.go('/profile');
                  }
                },
        ),
        title: Text(
          isOromo ? 'Odeeffannoo fayyadamaa' : 'የተጠቃሚ መረጃ',
          style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(22),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SizedBox(height: 20),

                Center(
                  child: Container(
                    width: 100,
                    height: 100,
                    decoration: BoxDecoration(
                      color: colors.primaryContainer,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.person_outline_rounded,
                      size: 55,
                      color: colors.primary,
                    ),
                  ),
                ),

                const SizedBox(height: 18),

                Text(
                  isOromo ? 'Odeeffannoo kee haaromsi' : 'የግል መረጃዎን ያዘምኑ',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 21,
                    fontWeight: FontWeight.bold,
                    color: colors.onSurface,
                  ),
                ),

                const SizedBox(height: 8),

                Text(
                  isOromo
                      ? 'Maqaa, lakkoofsa bilbilaa fi email kee haaromsuu dandeessa.'
                      : 'ስምዎን፣ ስልክ ቁጥርዎን እና Emailዎን ማዘመን ይችላሉ።',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 14,
                    height: 1.6,
                    color: colors.onSurfaceVariant,
                  ),
                ),

                const SizedBox(height: 30),

                _buildLabel(isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም', colors),

                const SizedBox(height: 9),

                TextFormField(
                  controller: _fullNameController,
                  textCapitalization: TextCapitalization.words,
                  keyboardType: TextInputType.name,
                  decoration: _inputDecoration(
                    hint: isOromo ? 'Maqaa kee galchi' : 'ሙሉ ስምዎን ያስገቡ',
                    icon: Icons.person_outline_rounded,
                    colors: colors,
                  ),
                  validator: (value) {
                    if (value == null || value.trim().length < 2) {
                      return isOromo
                          ? 'Maqaa sirrii galchi.'
                          : 'እባክዎ ትክክለኛ ሙሉ ስም ያስገቡ።';
                    }

                    if (value.trim().length > 150) {
                      return isOromo
                          ? 'Maqaan baay’ee dheeraa dha.'
                          : 'ሙሉ ስሙ ከ150 ቁምፊዎች መብለጥ የለበትም።';
                    }

                    return null;
                  },
                ),

                const SizedBox(height: 21),

                _buildLabel(isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር', colors),

                const SizedBox(height: 9),

                TextFormField(
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  decoration: _inputDecoration(
                    hint: isOromo
                        ? 'Lakkoofsa bilbilaa galchi'
                        : 'ስልክ ቁጥርዎን ያስገቡ',
                    icon: Icons.phone_outlined,
                    colors: colors,
                  ),
                  validator: (value) {
                    final phone = value?.trim() ?? '';
                    final normalized = phone.replaceAll(RegExp(r'[\s()-]'), '');

                    if (normalized.isEmpty) {
                      return isOromo
                          ? 'Lakkoofsi bilbilaa barbaachisaa dha.'
                          : 'ስልክ ቁጥር ያስፈልጋል።';
                    }

                    if (!RegExp(r'^\+?[0-9]{7,20}$').hasMatch(normalized)) {
                      return isOromo
                          ? 'Lakkoofsa bilbilaa sirrii galchi.'
                          : 'ትክክለኛ ስልክ ቁጥር ያስገቡ።';
                    }

                    return null;
                  },
                ),

                const SizedBox(height: 21),

                _buildLabel(
                  isOromo ? 'Email (filannoo)' : 'Email (አማራጭ)',
                  colors,
                ),

                const SizedBox(height: 9),

                TextFormField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: _inputDecoration(
                    hint: isOromo ? 'Email kee galchi' : 'Emailዎን ያስገቡ',
                    icon: Icons.email_outlined,
                    colors: colors,
                  ),
                  validator: (value) {
                    final email = value?.trim() ?? '';

                    if (email.isEmpty) return null;

                    if (email.length > 255 ||
                        !RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
                            .hasMatch(email)) {
                      return isOromo
                          ? 'Email sirrii galchi.'
                          : 'ትክክለኛ Email ያስገቡ።';
                    }

                    return null;
                  },
                ),

                const SizedBox(height: 32),

                SizedBox(
                  height: 54,
                  child: FilledButton(
                    onPressed: _isSaving ? null : _saveProfile,
                    style: FilledButton.styleFrom(
                      backgroundColor: colors.primary,
                      foregroundColor: colors.onPrimary,
                      disabledBackgroundColor: colors.primary.withValues(
                        alpha: 0.5,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(15),
                      ),
                    ),
                    child: _isSaving
                        ? const SizedBox(
                            width: 23,
                            height: 23,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.5,
                              color: Colors.white,
                            ),
                          )
                        : Text(
                            isOromo ? 'Odeeffannoo haaromsi' : 'መረጃውን አዘምን',
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                  ),
                ),

                const SizedBox(height: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLabel(String text, ColorScheme colors) {
    return Text(
      text,
      style: TextStyle(
        fontSize: 14,
        fontWeight: FontWeight.w700,
        color: colors.onSurface,
      ),
    );
  }

  InputDecoration _inputDecoration({
    required String hint,
    required IconData icon,
    required ColorScheme colors,
  }) {
    return InputDecoration(
      hintText: hint,
      prefixIcon: Icon(icon, color: colors.primary),
      filled: true,
      fillColor: colors.surfaceContainerLow,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 17),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.primary, width: 1.7),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Colors.red),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: Colors.red, width: 1.5),
      ),
    );
  }
}
