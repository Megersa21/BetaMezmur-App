import 'dart:math' as math;

import 'package:flutter/material.dart';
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
  final _formKey = GlobalKey<FormState>();

  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();

  late final AnimationController _backgroundController;

  bool _obscurePassword = true;
  bool _submitted = false;
  bool _isEditing = false;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();

    _backgroundController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 18),
    )..repeat();

    final auth = ref.read(authDemoProvider);

    _nameController.text = auth.fullName ?? '';
    _emailController.text = auth.email ?? '';
    _phoneController.text = auth.phone ?? '';
  }

  @override
  void dispose() {
    _backgroundController.dispose();
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  String? _validateName(String? value, bool isOromo) {
    final name = value?.trim() ?? '';

    if (name.isEmpty) {
      return isOromo ? 'Maaloo maqaa guutuu galchi.' : 'እባክዎ ሙሉ ስምዎን ያስገቡ።';
    }

    final parts = name.split(RegExp(r'\s+'));

    if (parts.length < 2) {
      return isOromo
          ? 'Maqaa jalqabaa fi maqaa akaakayyuu galchi.'
          : 'እባክዎ የመጀመሪያ እና የአባት ስም ያስገቡ።';
    }

    final hasLetters = RegExp(r'[A-Za-z\u1200-\u137F]').hasMatch(name);

    if (!hasLetters) {
      return isOromo ? 'Maqaan qubee qabaachuu qaba.' : 'ስምዎ ፊደላትን መያዝ አለበት።';
    }

    return null;
  }

  String? _validateEmail(String? value, bool isOromo) {
    final email = value?.trim() ?? '';

    if (email.isEmpty) {
      if (_phoneController.text.trim().isEmpty) {
        return isOromo
            ? 'Imeelii ykn lakkoofsa bilbilaa galchi.'
            : 'ኢሜይል ወይም ስልክ ቁጥር ያስገቡ።';
      }
      return null;
    }

    final emailPattern = RegExp(
      r'^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$',
      caseSensitive: false,
    );

    if (!emailPattern.hasMatch(email)) {
      return isOromo ? 'Imeelii sirrii galcha.' : 'ትክክለኛ ኢሜይል ያስገቡ።';
    }

    return null;
  }

  String? _validatePhone(String? value, bool isOromo) {
    final phone = value?.trim() ?? '';

    if (phone.isEmpty) {
      if (_emailController.text.trim().isEmpty) {
        return isOromo
            ? 'Imeelii ykn lakkoofsa bilbilaa galcha.'
            : 'ኢሜይል ወይም ስልክ ቁጥር ያስገቡ።';
      }
      return null;
    }

    final normalizedPhone = phone.replaceAll(RegExp(r'[\s()-]'), '');

    final phonePattern = RegExp(r'^(?:\+251|0)(?:9|7)\d{8}$');

    if (!phonePattern.hasMatch(normalizedPhone)) {
      return isOromo
          ? 'Lakkoofsa bilbilaa Itoophiyaa sirrii galcha.'
          : 'ትክክለኛ የኢትዮጵያ ሞባይል ቁጥር ያስገቡ።';
    }

    return null;
  }

  String? _validatePassword(String? value, bool isOromo) {
    final password = value ?? '';

    if (password.isEmpty) {
      return isOromo ? 'Jecha icciitii galcha.' : 'እባክዎ የይለፍ ቃል ያስገቡ።';
    }

    if (password.length < 8) {
      return isOromo
          ? 'Jecha icciitii yoo xiqqaate qubee 8 qabaachuu qaba.'
          : 'የይለፍ ቃሉ ቢያንስ 8 ቁምፊዎች መሆን አለበት።';
    }

    if (!RegExp(r'[A-Za-z]').hasMatch(password) ||
        !RegExp(r'[0-9]').hasMatch(password)) {
      return isOromo
          ? 'Qubee fi lakkoofsa walitti maka.'
          : 'የይለፍ ቃሉ ፊደል እና ቁጥር ማካተት አለበት።';
    }

    return null;
  }

  Future<void> _onRegisterPressed(bool isOromo) async {
    if (_isSaving) return;

    setState(() => _submitted = true);

    if (!(_formKey.currentState?.validate() ?? false)) {
      return;
    }

    setState(() => _isSaving = true);

    try {
      final name = _nameController.text.trim();
      final email = _emailController.text.trim();
      final phone = _phoneController.text.trim();

      // DEMO ONLY:
      // Password is validated but is not stored.
      await ref
          .read(authDemoProvider.notifier)
          .registerUser(
            fullName: name,
            email: email.isNotEmpty ? email : null,
            phone: phone.isNotEmpty ? phone : null,
          );

      if (!mounted) return;

      setState(() {
        _isEditing = false;
        _isSaving = false;
      });

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Galmeen milkaa\'inaan xumurameera!'
                : 'በተሳካ ሁኔታ ተመዝግበዋል!',
          ),
        ),
      );
      debugPrint('REGISTRATION: Navigating to /welcome');
      context.go('/welcome');
    } catch (_) {
      if (!mounted) return;

      setState(() => _isSaving = false);

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Dogoggorri uumameera. Irra deebi\'a yaala.'
                : 'ስህተት ተፈጥሯል። እንደገና ይሞክሩ።',
          ),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final user = ref.watch(authDemoProvider);
    final colors = Theme.of(context).colorScheme;

    final isRegistered = user.isRegistered && !_isEditing;

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isRegistered
              ? (isOromo ? 'Odeeffannoo Galmee' : 'የምዝገባ መረጃ')
              : (isOromo ? 'Galmee' : 'ምዝገባ'),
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
                  horizontal: 24,
                  vertical: 16,
                ),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 430),
                  child: isRegistered
                      ? _buildRegisteredDeviceCard(context, user, isOromo)
                      : _buildRegistrationForm(context, isOromo),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRegisteredDeviceCard(
    BuildContext context,
    UserAuthState user,
    bool isOromo,
  ) {
    final colors = Theme.of(context).colorScheme;

    return Column(
      children: [
        Container(
          width: 84,
          height: 84,
          decoration: BoxDecoration(
            color: colors.primaryContainer,
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: colors.primary.withValues(alpha: 0.2),
                blurRadius: 20,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Icon(Icons.verified_rounded, size: 46, color: colors.primary),
        ),
        const SizedBox(height: 18),
        Text(
          isOromo ? 'Galmaa\'eera' : 'ተመዝግበዋል',
          style: Theme.of(context).textTheme.headlineSmall
              ?.copyWith(fontWeight: FontWeight.bold, color: colors.onSurface),
        ),
        const SizedBox(height: 8),
        Text(
          isOromo
              ? 'Al tokko qofa galmaa\'uun gahaadha.'
              : 'አንድ ጊዜ ብቻ መመዝገብ በቂ ነው።',
          textAlign: TextAlign.center,
          style: TextStyle(color: colors.onSurfaceVariant),
        ),
        const SizedBox(height: 24),
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: colors.surface,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: colors.outlineVariant),
            boxShadow: [
              BoxShadow(
                color: colors.shadow.withValues(alpha: 0.05),
                blurRadius: 16,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: Column(
            children: [
              _buildDetailRow(
                icon: Icons.person_outline_rounded,
                label: isOromo ? 'Maqaa Guutuu' : 'ሙሉ ስም',
                value: user.fullName ?? '-',
              ),
              if (user.email != null && user.email!.isNotEmpty) ...[
                const Divider(height: 24),
                _buildDetailRow(
                  icon: Icons.mail_outline_rounded,
                  label: isOromo ? 'Imeelii' : 'ኢሜይል',
                  value: user.email!,
                ),
              ],
              if (user.phone != null && user.phone!.isNotEmpty) ...[
                const Divider(height: 24),
                _buildDetailRow(
                  icon: Icons.phone_outlined,
                  label: isOromo ? 'Bilbila' : 'ስልክ ቁጥር',
                  value: user.phone!,
                ),
              ],
              const Divider(height: 24),
              _buildDetailRow(
                icon: Icons.check_circle_outline_rounded,
                label: isOromo ? 'Haala Galmee' : 'የምዝገባ ሁኔታ',
                value: isOromo ? 'Galmaa\'eera' : 'ተመዝግቧል',
                valueColor: Colors.green,
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        SizedBox(
          width: double.infinity,
          child: FilledButton(
            onPressed: () => context.go('/home'),
            child: Text(isOromo ? 'Gara Manatti Deebi\'i' : 'ወደ ዋና ገጽ ሂድ'),
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton(
            onPressed: () => setState(() => _isEditing = true),
            child: Text(isOromo ? 'Odeeffannoo Jijjiira' : 'መረጃ ያዘምኑ'),
          ),
        ),
      ],
    );
  }

  Widget _buildDetailRow({
    required IconData icon,
    required String label,
    required String value,
    Color? valueColor,
  }) {
    final colors = Theme.of(context).colorScheme;

    return Row(
      children: [
        Icon(icon, color: colors.primary, size: 21),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            label,
            style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
          ),
        ),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.bold,
              color: valueColor ?? colors.onSurface,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildRegistrationForm(BuildContext context, bool isOromo) {
    final colors = Theme.of(context).colorScheme;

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
              width: 76,
              height: 76,
              decoration: BoxDecoration(
                color: colors.primaryContainer,
                shape: BoxShape.circle,
                border: Border.all(
                  color: colors.primary.withValues(alpha: 0.25),
                ),
              ),
              child: Icon(
                Icons.app_registration_rounded,
                size: 38,
                color: colors.primary,
              ),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            isOromo ? 'Galmee ' : ' ምዝገባ',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
              fontWeight: FontWeight.bold,
              color: colors.onSurface,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            isOromo
                ? 'Odeeffannoo keessan galchatii itti fufa.'
                : 'እባክዎ መረጃዎን ያስገቡና ይቀጥሉ።',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 13, color: colors.onSurfaceVariant),
          ),
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: colors.surface.withValues(alpha: 0.96),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: colors.outlineVariant),
              boxShadow: [
                BoxShadow(
                  color: colors.shadow.withValues(alpha: 0.06),
                  blurRadius: 18,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _fieldLabel(isOromo ? 'Maqaa Guutuu *' : 'ሙሉ ስም *'),
                TextFormField(
                  controller: _nameController,
                  keyboardType: TextInputType.name,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  decoration: _inputDecoration(
                    hint: isOromo ? 'Fkn: Yoonaas Dassaalany' : 'ምሳሌ፡ ዮናስ ደሳለኝ',
                    icon: Icons.person_outline_rounded,
                  ),
                  validator: (value) => _validateName(value, isOromo),
                ),
                const SizedBox(height: 16),
                _fieldLabel(isOromo ? 'Imeelii (Filannoo)' : 'ኢሜይል (አማራጭ)'),
                TextFormField(
                  controller: _emailController,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  autocorrect: false,
                  decoration: _inputDecoration(
                    hint: 'example@email.com',
                    icon: Icons.mail_outline_rounded,
                  ),
                  validator: (value) => _validateEmail(value, isOromo),
                ),
                const SizedBox(height: 16),
                _fieldLabel(
                  isOromo ? 'Lakkoofsa Bilbilaa (Filannoo)' : 'ስልክ ቁጥር (አማራጭ)',
                ),
                TextFormField(
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  decoration: _inputDecoration(
                    hint: '+251 95 536 2180',
                    icon: Icons.phone_outlined,
                  ),
                  validator: (value) => _validatePhone(value, isOromo),
                ),
                const SizedBox(height: 8),
                Text(
                  isOromo
                      ? 'Imeelii ykn lakkoofsa bilbilaa tokko galchuun dirqama.'
                      : 'ከኢሜይል ወይም ከስልክ ቁጥር አንዱን ማስገባት ያስፈልጋል።',
                  style: TextStyle(
                    fontSize: 12,
                    color: colors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 16),
                _fieldLabel(isOromo ? 'Jecha Icceetii *' : 'የይለፍ ቃል *'),
                TextFormField(
                  controller: _passwordController,
                  obscureText: _obscurePassword,
                  textInputAction: TextInputAction.done,
                  decoration:
                      _inputDecoration(
                        hint: '••••••••',
                        icon: Icons.lock_outline_rounded,
                      ).copyWith(
                        suffixIcon: IconButton(
                          onPressed: () {
                            setState(() {
                              _obscurePassword = !_obscurePassword;
                            });
                          },
                          icon: Icon(
                            _obscurePassword
                                ? Icons.visibility_off_outlined
                                : Icons.visibility_outlined,
                          ),
                        ),
                      ),
                  validator: (value) => _validatePassword(value, isOromo),
                ),
                const SizedBox(height: 8),
                Text(
                  isOromo
                      ? 'Qubee 8, qubee fi lakkoofsa tokko yoo xiqqaate qabaachuu qaba.'
                      : 'ቢያንስ 8 ቁምፊዎች፣  ፊደል እና  ቁጥር ያካትቱ።',
                  style: TextStyle(
                    fontSize: 12,
                    color: colors.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 22),
          SizedBox(
            height: 52,
            child: FilledButton(
              onPressed: _isSaving ? null : () => _onRegisterPressed(isOromo),
              child: _isSaving
                  ? const SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Text(
                      isOromo ? 'Galmaa\'i' : 'ይመዝገቡ',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
            ),
          ),
          if (_isEditing) ...[
            const SizedBox(height: 10),
            TextButton(
              onPressed: () => setState(() => _isEditing = false),
              child: Text(isOromo ? 'Dhiisi' : 'ይቅር'),
            ),
          ],
          const SizedBox(height: 12),
        ],
      ),
    );
  }

  Widget _fieldLabel(String label) {
    final colors = Theme.of(context).colorScheme;

    return Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: colors.onSurface,
        ),
      ),
    );
  }

  InputDecoration _inputDecoration({
    required String hint,
    required IconData icon,
  }) {
    final colors = Theme.of(context).colorScheme;

    return InputDecoration(
      hintText: hint,
      prefixIcon: Icon(icon, color: colors.primary),
      filled: true,
      fillColor: colors.surfaceContainerHighest.withValues(alpha: 0.45),
      hintStyle: TextStyle(
        color: colors.onSurfaceVariant.withValues(alpha: 0.7),
        fontSize: 14,
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: BorderSide(color: colors.outlineVariant),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: BorderSide(color: colors.primary, width: 1.6),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: BorderSide(color: colors.error),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(13),
        borderSide: BorderSide(color: colors.error, width: 1.5),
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

    // Preserve the original background color palette.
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

    // Moving purple and lavender aurora lights.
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

    // Wide flowing aurora ribbons.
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

      // A finer light trail inside each ribbon.
      final trailPaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0
        ..strokeCap = StrokeCap.round
        ..color = colors.primary.withValues(alpha: isDark ? 0.15 : 0.09);

      canvas.drawPath(path, trailPaint);
    }

    // Slowly drifting light particles.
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

    // Subtle glowing accents.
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
