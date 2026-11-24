import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../data/auth_demo_provider.dart';

class RegistrationScreen extends ConsumerStatefulWidget {
  const RegistrationScreen({super.key});

  @override
  ConsumerState<RegistrationScreen> createState() => _RegistrationScreenState();
}

class _RegistrationScreenState extends ConsumerState<RegistrationScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _backgroundController;

  final _formKey = GlobalKey<FormState>();
  final _fullNameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();

  bool _isRegistering = false;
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

      final auth = ref.read(authDemoProvider);

      if (auth.isSignedIn) {
        context.go('/welcome');
      }
    });
  }

  @override
  void dispose() {
    _backgroundController.dispose();
    _fullNameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _register(bool isOromo) async {
    if (_isRegistering) return;

    FocusScope.of(context).unfocus();

    if (!_formKey.currentState!.validate()) return;

    setState(() => _isRegistering = true);

    try {
      await ref
          .read(authDemoProvider.notifier)
          .registerMobileUser(
            fullName: _fullNameController.text.trim(),
            phone: '+251${_phoneController.text.trim()}',
            email: _emailController.text.trim().isEmpty
                ? null
                : _emailController.text.trim(),
            password: _passwordController.text,
          );

      if (!mounted) return;

      final auth = ref.read(authDemoProvider);

      if (auth.isSignedIn) {
        context.go('/welcome');
      }
    } catch (_) {
      // The provider stores the error for display on this screen.
    } finally {
      if (mounted) {
        setState(() => _isRegistering = false);
      }
    }
  }

  String? _validateFullName(String? value, bool isOromo) {
    final fullName = value?.trim() ?? '';

    if (fullName.isEmpty) {
      return isOromo ? 'Maqaan guutuun barbaachisaadha.' : 'ሙሉ ስም ያስፈልጋል።';
    }

    if (fullName.length < 3) {
      return isOromo
          ? 'Maqaan guutuun yoo xiqqaate qubee 3 qabaachuu qaba.'
          : 'ሙሉ ስም ቢያንስ 3 ፊደላት መያዝ አለበት።';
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

    if (!RegExp(r'^[97]\d{8}$').hasMatch(phone)) {
      return isOromo
          ? 'Lakkoofsa bilbilaa sirrii galchi (lakkoofsa 9).'
          : 'ትክክለኛ 9 አሃዝ ያለው ስልክ ቁጥር ያስገቡ።';
    }

    return null;
  }

  String? _validateEmail(String? value, bool isOromo) {
    final email = value?.trim() ?? '';

    if (email.isEmpty) return null;

    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) {
      return isOromo ? 'Imeelii sirrii galchi.' : 'ትክክለኛ ኢሜይል ያስገቡ።';
    }

    return null;
  }

  String? _validatePassword(String? value, bool isOromo) {
    final password = value ?? '';

    if (password.isEmpty) {
      return isOromo ? 'Jecha iccitii barbaachisaadha.' : 'የይለፍ ቃል ያስፈልጋል።';
    }

    if (password.length < 8) {
      return isOromo
          ? 'Jecha iccitii yoo xiqqaate qubee 8 qabaachuu qaba.'
          : 'የይለፍ ቃሉ ቢያንስ 8 ቁምፊዎች ሊኖሩት ይገባል።';
    }

    if (utf8Length(password) > 72) {
      return isOromo
          ? 'Jecha iccitii baay\'ee dheeraa dha.'
          : 'የይለፍ ቃሉ ከ72 UTF-8 ባይቶች መብለጥ የለበትም።';
    }

    return null;
  }

  int utf8Length(String value) {
    return value.runes.fold(0, (total, rune) {
      if (rune <= 0x7F) return total + 1;
      if (rune <= 0x7FF) return total + 2;
      if (rune <= 0xFFFF) return total + 3;
      return total + 4;
    });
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

    final isLoading = _isRegistering || !user.isInitialized;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isOromo ? 'Galmee' : 'ምዝገባ',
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
                  painter: _RegistrationBackgroundPainter(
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
                                ? 'Galmee keessan uumuuf odeeffannoo armaan gadii guuta.'
                                : 'መለያዎን ለመፍጠር ከታች ያሉትን መረጃዎች ያስገቡ።',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 14,
                              height: 1.7,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 12),

                          // Full name
                          TextFormField(
                            controller: _fullNameController,
                            enabled: !isLoading,
                            textCapitalization: TextCapitalization.words,
                            autofillHints: const [AutofillHints.name],
                            decoration: _inputDecoration(
                              label: isOromo ? 'Maqaa guutuu' : 'ሙሉ ስም',
                              icon: Icons.person_outline_rounded,
                              colors: colors,
                            ),
                            validator: (value) =>
                                _validateFullName(value, isOromo),
                          ),
                          const SizedBox(height: 8),

                          // Phone number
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
                            decoration: _inputDecoration(
                              label: isOromo ? 'Lakkoofsa bilbilaa' : 'ስልክ ቁጥር',
                              hint: '9XXXXXXXX',
                              icon: Icons.phone_outlined,
                              colors: colors,
                            ).copyWith(prefixText: '+251 ', counterText: ''),
                            maxLength: 9,
                            validator: (value) =>
                                _validatePhone(value, isOromo),
                          ),
                          const SizedBox(height: 16),

                          // Optional email
                          TextFormField(
                            controller: _emailController,
                            enabled: !isLoading,
                            keyboardType: TextInputType.emailAddress,
                            autofillHints: const [AutofillHints.email],
                            decoration: _inputDecoration(
                              label: isOromo
                                  ? 'Imeelii (dirqama miti)'
                                  : 'ኢሜይል (አማራጭ)',
                              icon: Icons.email_outlined,
                              colors: colors,
                            ),
                            validator: (value) =>
                                _validateEmail(value, isOromo),
                          ),
                          const SizedBox(height: 16),

                          // Password
                          TextFormField(
                            controller: _passwordController,
                            enabled: !isLoading,
                            obscureText: _obscurePassword,
                            autofillHints: const [AutofillHints.newPassword],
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

                          const SizedBox(height: 18),

                          if (user.registrationError != null) ...[
                            const SizedBox(height: 18),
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

                          const SizedBox(height: 24),

                          SizedBox(
                            width: double.infinity,
                            height: 44,
                            child: FilledButton(
                              onPressed: isLoading
                                  ? null
                                  : () => _register(isOromo),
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
                                      isOromo ? 'Galmaa’a' : 'ይመዝገቡ',
                                      style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                            ),
                          ),

                          const SizedBox(height: 13),
                          Text(
                            isOromo
                                ? 'Odeeffannoon keessan nageenyaan ni eegama.'
                                : 'የመለያዎ መረጃ በደህንነት ይጠበቃል።',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 11,
                              color: colors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: 12),

                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Flexible(
                                child: Text(
                                  isOromo
                                      ? 'Herrega duraan qabduu?'
                                      : 'አስቀድመው መለያ አለዎት?',
                                  style: TextStyle(
                                    color: colors.onSurfaceVariant,
                                  ),
                                ),
                              ),
                              TextButton(
                                onPressed: isLoading
                                    ? null
                                    : () => context.go('/login'),
                                child: Text(
                                  isOromo ? 'Seeni' : 'ይግቡ',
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

class _RegistrationBackgroundPainter extends CustomPainter {
  final double progress;
  final ColorScheme colors;
  final bool isDark;

  _RegistrationBackgroundPainter({
    required this.progress,
    required this.colors,
    required this.isDark,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final w = size.width;
    final h = size.height;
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

    _drawAuroraGlow(
      canvas,
      Offset(
        w * (0.12 + 0.18 * math.sin(angle)),
        h * (0.18 + 0.12 * math.cos(angle)),
      ),
      w * 0.72,
      colors.primary,
      isDark ? 0.32 : 0.19,
    );

    _drawAuroraGlow(
      canvas,
      Offset(
        w * (0.88 + 0.15 * math.cos(angle + 1.5)),
        h * (0.72 + 0.13 * math.sin(angle + 1.5)),
      ),
      w * 0.70,
      const Color(0xFFB99BD8),
      isDark ? 0.28 : 0.16,
    );

    _drawAuroraGlow(
      canvas,
      Offset(
        w * (0.50 + 0.24 * math.sin(angle + 3)),
        h * (0.48 + 0.16 * math.cos(angle + 3)),
      ),
      w * 0.52,
      const Color(0xFFD4AF75),
      isDark ? 0.14 : 0.085,
    );

    for (int i = 0; i < 7; i++) {
      final path = Path();
      final baseY = h * (0.16 + i * 0.115);
      final movement = angle + i * 0.65;

      path.moveTo(-w * 0.15, baseY);
      path.cubicTo(
        w * 0.22,
        baseY + math.sin(movement) * h * 0.16,
        w * 0.62,
        baseY + math.cos(movement + 1) * h * 0.14,
        w * 1.15,
        baseY + math.sin(movement + 2) * h * 0.13,
      );

      final ribbonPaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 30 + i * 5
        ..strokeCap = StrokeCap.round
        ..color = (i.isEven ? colors.primary : const Color(0xFFB99BD8))
            .withValues(alpha: isDark ? 0.065 : 0.045)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 24);

      canvas.drawPath(path, ribbonPaint);

      final trailPaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2
        ..strokeCap = StrokeCap.round
        ..color = colors.primary.withValues(alpha: isDark ? 0.15 : 0.09);

      canvas.drawPath(path, trailPaint);
    }

    for (int i = 0; i < 38; i++) {
      final seedX = (i * 83.0) % w;
      final seedY = (i * 107.0) % h;

      final x = (seedX + math.sin(angle + i * 0.4) * 28 + w) % w;
      final y = (seedY + math.cos(angle + i * 0.6) * 24 + h) % h;

      final opacity = (0.12 + 0.12 * math.sin(angle + i * 0.8)).clamp(
        0.0,
        0.25,
      );

      final particlePaint = Paint()
        ..color = (i.isEven ? colors.primary : const Color(0xFFD4AF75))
            .withValues(alpha: opacity);

      canvas.drawCircle(Offset(x, y), i % 5 == 0 ? 2.8 : 1.5, particlePaint);
    }

    for (int i = 0; i < 3; i++) {
      final x = w * (0.2 + i * 0.3);
      final y = h * (0.25 + 0.2 * math.sin(angle + i));

      final accentPaint = Paint()
        ..color = colors.primary.withValues(alpha: isDark ? 0.18 : 0.10)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 8);

      canvas.drawCircle(
        Offset(x, y),
        3 + 2 * math.sin(angle + i).abs(),
        accentPaint,
      );
    }
  }

  void _drawAuroraGlow(
    Canvas canvas,
    Offset center,
    double radius,
    Color color,
    double opacity,
  ) {
    final paint = Paint()
      ..shader = RadialGradient(
        colors: [
          color.withValues(alpha: opacity),
          color.withValues(alpha: opacity * 0.65),
          color.withValues(alpha: 0),
        ],
        stops: const [0, 0.48, 1],
      ).createShader(Rect.fromCircle(center: center, radius: radius));

    canvas.drawCircle(center, radius, paint);
  }

  @override
  bool shouldRepaint(covariant _RegistrationBackgroundPainter oldDelegate) {
    return oldDelegate.progress != progress ||
        oldDelegate.colors != colors ||
        oldDelegate.isDark != isDark;
  }
}
