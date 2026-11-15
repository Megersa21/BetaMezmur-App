import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/widgets/app_bottom_nav_bar.dart';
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
  bool _isEditing = false;

  @override
  void initState() {
    super.initState();
    final auth = ref.read(authDemoProvider);
    if (auth.fullName != null) {
      _nameController.text = auth.fullName!;
    }
    if (auth.email != null) {
      _emailController.text = auth.email!;
    }
    if (auth.phone != null) {
      _phoneController.text = auth.phone!;
    }
  }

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

      await ref
          .read(authDemoProvider.notifier)
          .registerUser(
            fullName: name,
            email: email.isNotEmpty ? email : null,
            phone: phone.isNotEmpty ? phone : null,
          );

      if (mounted) {
        setState(() => _isEditing = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('በተሳካ ሁኔታ ተመዝግቧል! / Halaa gariin galmaa\'eera!'),
            backgroundColor: AppColors.primaryDark,
          ),
        );
        context.go('/home');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final user = ref.watch(authDemoProvider);
    final isRegistered = user.isRegistered && !_isEditing;

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        title: Text(
          isRegistered
              ? (isOromo ? 'Eenyummaa Meeshaa' : 'የመሣሪያ መለያ')
              : (isOromo ? 'Galmee ' : ' ምዝገባ'),
        ),
        actions: [
          TextButton.icon(
            onPressed: () {
              final newLang = isOromo ? AppLanguage.amharic : AppLanguage.oromo;
              ref.read(languageProvider.notifier).changeLanguage(newLang);
            },
            icon: const Icon(
              Icons.language_rounded,
              size: 18,
              color: AppColors.primary,
            ),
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
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 3),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: isRegistered
                  ? _buildRegisteredDeviceCard(context, user, isOromo)
                  : _buildRegistrationForm(context, isOromo),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildRegisteredDeviceCard(
    BuildContext context,
    UserAuthState user,
    bool isOromo,
  ) {
    return Column(
      children: [
        Container(
          width: 84,
          height: 84,
          decoration: BoxDecoration(
            color: AppColors.primaryLight,
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: AppColors.primary.withValues(alpha: 0.2),
                blurRadius: 18,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: const Icon(
            Icons.verified_rounded,
            size: 46,
            color: AppColors.primary,
          ),
        ),
        const SizedBox(height: 18),
        Text(
          isOromo ? ' Galmaa\'eera' : ' ተመዝግቧል',
          style: const TextStyle(
            fontSize: 22,
            fontWeight: FontWeight.bold,
            color: AppColors.lightText,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          isOromo
              ? 'Al tokko qofa galmaa\'uun gahaadha.'
              : ' አንድ ጊዜ ብቻ መመዝገብ በቂ ነው።',
          textAlign: TextAlign.center,
          style: const TextStyle(
            fontSize: 14,
            color: AppColors.lightSecondaryText,
          ),
        ),
        const SizedBox(height: 24),

        // Profile details card
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppColors.lightBorder),
          ),
          child: Column(
            children: [
              _buildDetailRow(
                icon: Icons.person_outline_rounded,
                label: isOromo ? 'Maqaa Guutuu' : 'ሙሉ ስም',
                value: user.fullName ?? '-',
              ),
              if (user.email != null && user.email!.isNotEmpty) ...[
                const Divider(height: 20),
                _buildDetailRow(
                  icon: Icons.mail_outline_rounded,
                  label: isOromo ? 'Imeelii' : 'ኢሜይል',
                  value: user.email!,
                ),
              ],
              if (user.phone != null && user.phone!.isNotEmpty) ...[
                const Divider(height: 20),
                _buildDetailRow(
                  icon: Icons.phone_outlined,
                  label: isOromo ? 'Bilbila' : 'ስልክ ቁጥር',
                  value: user.phone!,
                ),
              ],
              const Divider(height: 20),
              _buildDetailRow(
                icon: Icons.check_circle_outline_rounded,
                label: isOromo ? 'Haala Galmee' : 'የምዝገባ ሁኔታ',
                value: isOromo ? 'Mirkanaa\'eera (Active)' : 'የነቃ (Active)',
                valueColor: AppColors.success,
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        // Action Buttons
        FilledButton(
          onPressed: () => context.go('/home'),
          child: Text(isOromo ? 'Gara Manatti Deebi\'i' : 'ወደ ዋና ገጽ ሂድ'),
        ),
        const SizedBox(height: 12),
        OutlinedButton(
          onPressed: () => setState(() => _isEditing = true),
          child: Text(isOromo ? 'Oodeeffannoo Jijjiiri' : 'መረጃ ያዘምኑ'),
        ),
      ],
    );
  }

  static Widget _buildDetailRow({
    required IconData icon,
    required String label,
    required String value,
    Color? valueColor,
  }) {
    return Row(
      children: [
        Icon(icon, color: AppColors.primary, size: 20),
        const SizedBox(width: 12),
        Text(
          label,
          style: const TextStyle(
            fontSize: 13,
            color: AppColors.lightSecondaryText,
          ),
        ),
        const Spacer(),
        Text(
          value,
          style: TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.bold,
            color: valueColor ?? AppColors.lightText,
          ),
        ),
      ],
    );
  }

  Widget _buildRegistrationForm(BuildContext context, bool isOromo) {
    return Form(
      key: _formKey,
      autovalidateMode: _submitted
          ? AutovalidateMode.onUserInteraction
          : AutovalidateMode.disabled,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Container(
              width: 68,
              height: 68,
              decoration: BoxDecoration(
                color: AppColors.primaryLight,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.app_registration_rounded,
                size: 34,
                color: AppColors.primary,
              ),
            ),
          ),
          const SizedBox(height: 14),
          Text(
            isOromo ? 'Galmee Meeshaa (Al Tokko)' : 'የመሣሪያ ምዝገባ (አንድ ጊዜ)',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: AppColors.lightText,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            isOromo
                ? 'Meeshaan kun al tokko erga galmaa\'ee booda irra deebi\'ee hin gaafatamu.'
                : 'ይህ መሣሪያ አንዴ ከተመዘገበ በኋላ ዳግም አይጠየቅም።',
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontSize: 13,
              color: AppColors.lightSecondaryText,
            ),
          ),
          const SizedBox(height: 16),

          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: AppColors.lightBorder),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Full Name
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
                  style: const TextStyle(
                    color: AppColors.lightText,
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                  ),
                  cursorColor: AppColors.primary,
                  controller: _nameController,
                  keyboardType: TextInputType.name,
                  textCapitalization: TextCapitalization.words,
                  decoration: InputDecoration(
                    hintText: isOromo
                        ? 'Fkn: Yoonaas Dassaalany'
                        : 'ምሳሌ፡ ዮናስ ደሳለኝ',
                    prefixIcon: const Icon(
                      Icons.person_outline_rounded,
                      color: AppColors.primary,
                    ),
                  ),
                  validator: (value) {
                    if (value == null || value.trim().isEmpty) {
                      return isOromo
                          ? 'Maqaan barbaachisaadha'
                          : 'እባክዎ ሙሉ ስምዎን ያስገቡ';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 11),

                // Email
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
                  style: const TextStyle(
                    color: AppColors.lightText,
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                  ),
                  cursorColor: AppColors.primary,
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                    hintText: 'betamezmur@email.com',
                    prefixIcon: Icon(
                      Icons.mail_outline_rounded,
                      color: AppColors.primary,
                    ),
                  ),
                  validator: (value) {
                    final email = value?.trim() ?? '';
                    final phone = _phoneController.text.trim();
                    if (email.isEmpty && phone.isEmpty) {
                      return isOromo
                          ? 'Imeelii ykn bilbila galchaa'
                          : 'ኢሜይል ወይም ስልክ ቁጥር ማስገባት አለብዎት';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 14),

                // Phone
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
                  style: const TextStyle(
                    color: AppColors.lightText,
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                  ),
                  cursorColor: AppColors.primary,
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                    hintText: '+251 91 2*4 **78',
                    prefixIcon: Icon(
                      Icons.phone_outlined,
                      color: AppColors.primary,
                    ),
                  ),
                  validator: (value) {
                    final phone = value?.trim() ?? '';
                    final email = _emailController.text.trim();
                    if (phone.isEmpty && email.isEmpty) {
                      return isOromo
                          ? 'Imeelii ykn bilbila galchaa'
                          : 'ኢሜይል ወይም ስልክ ቁጥር ማስገባት አለብዎት';
                    }
                    return null;
                  },
                ),
                const SizedBox(height: 14),

                // Password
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
                  style: const TextStyle(
                    color: AppColors.lightText,
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                  ),
                  cursorColor: AppColors.primary,
                  controller: _passwordController,
                  obscureText: _obscurePassword,
                  decoration: InputDecoration(
                    hintText: '••••••••',
                    prefixIcon: const Icon(
                      Icons.lock_outline_rounded,
                      color: AppColors.primary,
                    ),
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
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Register Button
          FilledButton(
            onPressed: _onRegisterPressed,
            child: Text(
              isOromo ? ' Galmaa\'a' : ' ይመዝገቡ',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
          ),

          if (_isEditing) ...[
            const SizedBox(height: 10),
            TextButton(
              onPressed: () => setState(() => _isEditing = false),
              child: Text(isOromo ? 'Dhiisi' : 'ይቅር'),
            ),
          ],
        ],
      ),
    );
  }
}
