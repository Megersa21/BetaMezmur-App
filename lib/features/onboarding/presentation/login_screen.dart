import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../data/auth_demo_provider.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _backgroundController;

  final _formKey = GlobalKey<FormState>();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _isLoggingIn = false;
  bool _obscurePassword = true;

  @override
  void initState() {
    super.initState();

    _backgroundController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 18),
    )..repeat();

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;

      if (ref.read(authDemoProvider).isSignedIn) {
        context.go('/home');
      }
    });
  }

  @override
  void dispose() {
    _backgroundController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _login(bool isOromo) async {
    if (_isLoggingIn) return;

    FocusScope.of(context).unfocus();

    if (!_formKey.currentState!.validate()) return;

    setState(() => _isLoggingIn = true);

    try {
      await ref
          .read(authDemoProvider.notifier)
          .loginMobileUser(
            phone: '+251${_phoneController.text.trim()}',
            password: _passwordController.text,
          );

      if (!mounted) return;

      final auth = ref.read(authDemoProvider);

      if (auth.isSignedIn) {
        context.go('/home');
      }
    } catch (_) {
      // The provider stores the error for display on this screen.
    } finally {
      if (mounted) {
        setState(() => _isLoggingIn = false);
      }
    }
  }

  String? _validatePhone(String? value, bool isOromo) {
    final phone = value?.trim() ?? '';

    if (phone.isEmpty) {
      return isOromo
          ? 'Lakkoofsi bilbilaa barbaachisaadha.'
          : 'ስልክ ቁጥር ያስፈልጋል።';
    }

    if (!RegExp(r'^[97]\d{8}$').hasMatch(phone)) {
      return isOromo
          ? 'Lakkoofsa bilbilaa sirrii galchi (9 lakkoofsa).'
          : 'ትክክለኛ 9 አሃዝ ያለው ስልክ ቁጥር ያስገቡ።';
    }

    return null;
  }

  String? _validatePassword(String? value, bool isOromo) {
    if (value == null || value.isEmpty) {
      return isOromo ? 'Jecha iccitii barbaachisaadha.' : 'የይለፍ ቃል ያስፈልጋል።';
    }

    return null;
  }

  InputDecoration _inputDecoration({
    required String label,
    required IconData icon,
    required ColorScheme colors,
    String? hint,
    Widget? suffixIcon,
  }) {
    return InputDecoration(
      labelText: label,
      hintText: hint,
      prefixIcon: Icon(icon),
      suffixIcon: suffixIcon,
      filled: true,
      fillColor: colors.surfaceContainerHighest.withValues(alpha: 0.35),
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
        borderSide: BorderSide(color: colors.error),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: colors.error, width: 1.7),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final user = ref.watch(authDemoProvider);
    final colors = Theme.of(context).colorScheme;

    final isLoading = _isLoggingIn || !user.isInitialized;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isOromo ? 'Seensa' : 'መግቢያ',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        actions: [
          TextButton.icon(
            onPressed: () {
              final newLanguage = isOromo
                  ? AppLanguage.amharic
                  : AppLanguage.oromo;

              ref.read(languageProvider.notifier).changeLanguage(newLanguage);
            },
            icon: const Icon(Icons.language_rounded),
            label: Text(isOromo ? 'አማርኛ' : 'Afaan Oromoo'),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: Stack(
        children: [
          Positioned.fill(
            child: AnimatedBuilder(
              animation: _backgroundController,
              builder: (context, child) {
                return CustomPaint(
                  painter: _LoginBackgroundPainter(
                    progress: _backgroundController.value,
                    colors: colors,
                    isDark: Theme.of(context).brightness == Brightness.dark,
                  ),
                  size: Size.infinite,
                );
              },
            ),
          ),
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 4,
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 430),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: colors.surface.withValues(alpha: 0.96),
                      borderRadius: BorderRadius.circular(26),
                      border: Border.all(color: colors.outlineVariant),
                      boxShadow: [
                        BoxShadow(
                          color: colors.shadow.withValues(alpha: 0.07),
                          blurRadius: 22,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        children: [
                          Container(
                            width: 64,
                            height: 64,
                            decoration: BoxDecoration(
                              color: colors.primaryContainer,
                              shape: BoxShape.circle,
                              boxShadow: [
                                BoxShadow(
                                  color: colors.primary.withValues(alpha: 0.18),
                                  blurRadius: 20,
                                  offset: const Offset(0, 6),
                                ),
                              ],
                            ),
                            child: Icon(
                              Icons.auto_stories_rounded,
                              size: 45,
                              color: colors.primary,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'BetaMezmur',
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.headlineSmall
                                ?.copyWith(
                                  fontWeight: FontWeight.w800,
                                  color: colors.onSurface,
                                ),
                          ),
                          const SizedBox(height: 5),
                          Text(
                            isOromo
                                ? 'Appii itti fufuuf seena.'
                                : 'ወደ መለያዎ በመግባት ይቀጥሉ።',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 14,
                              height: 1.7,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 20),

                          // Ethiopian phone number
                          TextFormField(
                            controller: _phoneController,
                            enabled: !isLoading,
                            keyboardType: TextInputType.phone,
                            autofillHints: const [
                              AutofillHints.telephoneNumber,
                            ],
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                              LengthLimitingTextInputFormatter(9),
                            ],
                            maxLength: 9,
                            decoration: _inputDecoration(
                              label: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                              hint: '9XXXXXXXX',
                              icon: Icons.phone_outlined,
                              colors: colors,
                            ).copyWith(prefixText: '+251 ', counterText: ''),
                            validator: (value) =>
                                _validatePhone(value, isOromo),
                          ),
                          const SizedBox(height: 12),

                          TextFormField(
                            controller: _passwordController,
                            enabled: !isLoading,
                            obscureText: _obscurePassword,
                            autofillHints: const [AutofillHints.password],
                            decoration: _inputDecoration(
                              label: isOromo ? 'Jecha iccitii' : 'የይለፍ ቃል',
                              icon: Icons.lock_outline_rounded,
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
                          Align(
                            alignment: Alignment.centerRight,
                            child: TextButton(
                              onPressed: isLoading
                                  ? null
                                  : () => context.push('/forgot-password'),
                              child: Text(
                                isOromo
                                    ? 'Jecha iccitii irraanfatteettaa?'
                                    : 'የይለፍ ቃል ረስተዋል?',
                                style: TextStyle(
                                  color: colors.primary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ),

                          if (user.registrationError != null) ...[
                            const SizedBox(height: 16),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(13),
                              decoration: BoxDecoration(
                                color: colors.errorContainer,
                                borderRadius: BorderRadius.circular(13),
                              ),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Icon(
                                    Icons.error_outline_rounded,
                                    color: colors.onErrorContainer,
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Text(
                                      user.registrationError!,
                                      style: TextStyle(
                                        color: colors.onErrorContainer,
                                        fontSize: 13,
                                        height: 1.5,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],

                          const SizedBox(height: 20),

                          SizedBox(
                            width: double.infinity,
                            height: 44,
                            child: FilledButton(
                              onPressed: isLoading
                                  ? null
                                  : () => _login(isOromo),
                              style: FilledButton.styleFrom(
                                backgroundColor: colors.primary,
                                foregroundColor: colors.onPrimary,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(15),
                                ),
                              ),
                              child: isLoading
                                  ? SizedBox(
                                      width: 23,
                                      height: 23,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2.5,
                                        color: colors.onPrimary,
                                      ),
                                    )
                                  : Text(
                                      isOromo ? 'Seeni' : 'ግባ',
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                            ),
                          ),

                          const SizedBox(height: 16),

                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Flexible(
                                child: Text(
                                  isOromo
                                      ? 'Herrega hin qabduu?'
                                      : 'መለያ የለዎትም?',
                                  style: TextStyle(
                                    color: colors.onSurfaceVariant,
                                  ),
                                ),
                              ),
                              TextButton(
                                onPressed: isLoading
                                    ? null
                                    : () => context.go('/register'),
                                child: Text(
                                  isOromo ? 'Galmaa’i' : 'ይመዝገቡ',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LoginBackgroundPainter extends CustomPainter {
  final double progress;
  final ColorScheme colors;
  final bool isDark;

  _LoginBackgroundPainter({
    required this.progress,
    required this.colors,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final angle = progress * 2 * math.pi;

    final backgroundPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [
          colors.surface,
          colors.primary.withValues(alpha: isDark ? 0.13 : 0.045),
          colors.surface,
        ],
      ).createShader(rect);

    canvas.drawRect(rect, backgroundPaint);

    final glowPaint = Paint()
      ..shader =
          RadialGradient(
            colors: [
              colors.primary.withValues(alpha: isDark ? 0.22 : 0.12),
              colors.primary.withValues(alpha: 0),
            ],
          ).createShader(
            Rect.fromCircle(
              center: Offset(
                size.width * (0.5 + 0.2 * math.sin(angle)),
                size.height * (0.45 + 0.15 * math.cos(angle)),
              ),
              radius: size.width * 0.8,
            ),
          );

    canvas.drawRect(rect, glowPaint);

    for (int i = 0; i < 24; i++) {
      final x = (i * 83.0 + math.sin(angle + i) * 24) % size.width;
      final y = (i * 107.0 + math.cos(angle + i * 0.7) * 20) % size.height;

      final particlePaint = Paint()
        ..color = colors.primary.withValues(
          alpha: 0.08 + 0.07 * math.sin(angle + i).abs(),
        );

      canvas.drawCircle(Offset(x, y), i % 4 == 0 ? 2.5 : 1.5, particlePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _LoginBackgroundPainter oldDelegate) {
    return oldDelegate.progress != progress ||
        oldDelegate.colors != colors ||
        oldDelegate.isDark != isDark;
  }
}
