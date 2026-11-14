import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../data/auth_demo_provider.dart';

class RegistrationScreen extends ConsumerStatefulWidget {
  const RegistrationScreen({super.key});

  @override
  ConsumerState<RegistrationScreen> createState() => _RegistrationScreenState();
}

class _RegistrationScreenState extends ConsumerState<RegistrationScreen> {
  final _formKey = GlobalKey<FormState>();

  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _obscurePassword = true;
  bool _submitted = false;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _onRegisterPressed() async {
    setState(() => _submitted = true);

    if (_formKey.currentState?.validate() ?? false) {
      final name = _nameController.text.trim();
      final email = _emailController.text.trim();
      final phone = _phoneController.text.trim();

      await ref.read(authDemoProvider.notifier).registerUser(
            fullName: name,
            email: email.isNotEmpty ? email : null,
            phone: phone.isNotEmpty ? phone : null,
          );

      if (mounted) {
        context.go('/welcome');
      }
    }
  }

  void _onReturningUserPressed() async {
    await ref.read(authDemoProvider.notifier).continueAsReturningUser();
    if (mounted) {
      context.go('/home');
    }
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        actions: [
          // Quick language switcher in AppBar
          TextButton.icon(
            onPressed: () {
              final newLang = isOromo ? AppLanguage.amharic : AppLanguage.oromo;
              ref.read(languageProvider.notifier).changeLanguage(newLang);
            },
            icon: const Icon(Icons.language_rounded, size: 20, color: AppColors.primary),
            label: Text(
              isOromo ? 'አማርኛ' : 'Afaan Oromoo',
              style: const TextStyle(
                color: AppColors.primaryDark,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Form(
                key: _formKey,
                autovalidateMode: _submitted
                    ? AutovalidateMode.onUserInteraction
                    : AutovalidateMode.disabled,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    // Spiritual Emblem & App Title
                    Center(
                      child: Container(
                        width: 72,
                        height: 72,
                        decoration: BoxDecoration(
                          color: AppColors.primaryLight,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withValues(alpha: 0.15),
                              blurRadius: 16,
                              offset: const Offset(0, 6),
                            ),
                          ],
                        ),
                        child: const Icon(
                          Icons.menu_book_rounded,
                          size: 38,
                          color: AppColors.primary,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'BetaMezmur',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                            color: AppColors.lightText,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.5,
                          ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      isOromo
                          ? 'Galmee Haaraa Uumi'
                          : 'አዲስ መለያ ይመዝገቡ',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontSize: 15,
                            color: AppColors.lightSecondaryText,
                          ),
                    ),
                    const SizedBox(height: 28),

                    // Card Form Container
                    Container(
                      padding: const EdgeInsets.all(22),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.04),
                            blurRadius: 18,
                            offset: const Offset(0, 8),
                          ),
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Full Name Field (Required)
                          Text(
                            isOromo ? 'Maqaa Guutuu *' : 'ሙሉ ስም *',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: AppColors.lightText,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _nameController,
                            keyboardType: TextInputType.name,
                            textCapitalization: TextCapitalization.words,
                            decoration: InputDecoration(
                              hintText: isOromo ? 'Fkn: Yoonaas Dassaalany' : 'ምሳሌ፡ ዮናስ ደሳለኝ',
                              prefixIcon: const Icon(Icons.person_outline_rounded, color: AppColors.primary),
                            ),
                            validator: (value) {
                              if (value == null || value.trim().isEmpty) {
                                return isOromo
                                    ? 'Maqaan guutuu barbaachisaadha'
                                    : 'እባክዎ ሙሉ ስምዎን ያስገቡ';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),

                          // Email Address Field (Optional, but one of Email/Phone required)
                          Text(
                            isOromo ? 'Imeelii (Filannoo)' : 'ኢሜይል (አማራጭ)',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: AppColors.lightText,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _emailController,
                            keyboardType: TextInputType.emailAddress,
                            decoration: InputDecoration(
                              hintText: 'example@email.com',
                              prefixIcon: const Icon(Icons.mail_outline_rounded, color: AppColors.primary),
                            ),
                            validator: (value) {
                              final email = value?.trim() ?? '';
                              final phone = _phoneController.text.trim();
                              if (email.isEmpty && phone.isEmpty) {
                                return isOromo
                                    ? 'Imeelii ykn lakkoofsa bilbilaa galchaa'
                                    : 'ኢሜይል ወይም ስልክ ቁጥር ማስገባት አለብዎት';
                              }
                              if (email.isNotEmpty &&
                                  !RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$').hasMatch(email)) {
                                return isOromo
                                    ? 'Imeeliin sirrii miti'
                                    : 'ትክክለኛ የኢሜይል አድራሻ ያስገቡ';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),

                          // Phone Number Field (Optional, but one of Email/Phone required)
                          Text(
                            isOromo ? 'Lakkoofsa Bilbilaa (Filannoo)' : 'ስልክ ቁጥር (አማራጭ)',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: AppColors.lightText,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _phoneController,
                            keyboardType: TextInputType.phone,
                            decoration: InputDecoration(
                              hintText: '+251 91 234 5678',
                              prefixIcon: const Icon(Icons.phone_outlined, color: AppColors.primary),
                            ),
                            validator: (value) {
                              final phone = value?.trim() ?? '';
                              final email = _emailController.text.trim();
                              if (phone.isEmpty && email.isEmpty) {
                                return isOromo
                                    ? 'Imeelii ykn lakkoofsa bilbilaa galchaa'
                                    : 'ኢሜይል ወይም ስልክ ቁጥር ማስገባት አለብዎት';
                              }
                              if (phone.isNotEmpty && phone.length < 9) {
                                return isOromo
                                    ? 'Lakkoofsi bilbilaa gahaa miti'
                                    : 'እባክዎ ትክክለኛ ስልክ ቁጥር ያስገቡ';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 16),

                          // Password Field (Required)
                          Text(
                            isOromo ? 'Jecha Icceetii *' : 'የይለፍ ቃል *',
                            style: const TextStyle(
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              color: AppColors.lightText,
                            ),
                          ),
                          const SizedBox(height: 6),
                          TextFormField(
                            controller: _passwordController,
                            obscureText: _obscurePassword,
                            decoration: InputDecoration(
                              hintText: '••••••••',
                              prefixIcon: const Icon(Icons.lock_outline_rounded, color: AppColors.primary),
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _obscurePassword
                                      ? Icons.visibility_off_outlined
                                      : Icons.visibility_outlined,
                                  color: AppColors.lightSecondaryText,
                                ),
                                onPressed: () {
                                  setState(() => _obscurePassword = !_obscurePassword);
                                },
                              ),
                            ),
                            validator: (value) {
                              if (value == null || value.trim().isEmpty) {
                                return isOromo
                                    ? 'Jecha icceetii galchaa'
                                    : 'እባክዎ የይለፍ ቃል ያስገቡ';
                              }
                              if (value.length < 6) {
                                return isOromo
                                    ? 'Yoo xiqqaate qubee 6 ta\'uu qaba'
                                    : 'የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 10),

                          // Help note
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Icon(
                                Icons.info_outline_rounded,
                                size: 16,
                                color: AppColors.primary,
                              ),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  isOromo
                                      ? 'Imeelii ykn lakkoofsa bilbilaa keessaa tokko galchuun gahaadha.'
                                      : 'ከኢሜይል ወይም ስልክ ቁጥር አንዱን ማስገባት በቂ ነው። ሁለቱንም ማስገባት ይችላሉ።',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: AppColors.lightSecondaryText,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Primary Register Button
                    FilledButton(
                      onPressed: _onRegisterPressed,
                      style: FilledButton.styleFrom(
                        backgroundColor: AppColors.primary,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        elevation: 1,
                      ),
                      child: Text(
                        isOromo ? 'Galmaa\'i (Register)' : 'ይመዝገቡ',
                        style: const TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    const SizedBox(height: 14),

                    // Returning user link
                    Center(
                      child: TextButton(
                        onPressed: _onReturningUserPressed,
                        child: Text.rich(
                          TextSpan(
                            text: isOromo
                                ? 'Kanaan dura galmoofteettaa? '
                                : 'አስቀድመው ተመዝግበዋል? ',
                            style: const TextStyle(
                              color: AppColors.lightSecondaryText,
                              fontSize: 14,
                            ),
                            children: [
                              TextSpan(
                                text: isOromo ? 'Gara Keessaa Darbi' : 'ቀጥታ ይግቡ',
                                style: const TextStyle(
                                  color: AppColors.primaryDark,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
