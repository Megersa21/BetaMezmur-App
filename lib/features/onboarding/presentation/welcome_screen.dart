import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../data/auth_demo_provider.dart';

class WelcomeScreen extends ConsumerStatefulWidget {
  const WelcomeScreen({super.key});

  @override
  ConsumerState<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends ConsumerState<WelcomeScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _backgroundController;

  Offset? _touchPoint;
  bool _isContinuing = false;

  @override
  void initState() {
    super.initState();

    _backgroundController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 16),
    )..repeat();
  }

  @override
  void dispose() {
    _backgroundController.dispose();
    super.dispose();
  }

  void _updateTouch(Offset position) {
    setState(() => _touchPoint = position);
  }

  Future<void> _onContinue() async {
    if (_isContinuing) return;

    setState(() => _isContinuing = true);

    try {
      await ref.read(authDemoProvider.notifier).continueAsReturningUser();

      if (!mounted) return;

      context.go('/home');
    } catch (_) {
      if (!mounted) return;

      setState(() => _isContinuing = false);

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            ref.read(languageProvider) == AppLanguage.oromo
                ? 'Rakkoon uumame. Irra deebi’i.'
                : 'ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።',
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
    final fullName = user.fullName?.trim() ?? '';
    final userName = fullName.isEmpty
        ? ''
        : fullName.split(RegExp(r'\s+')).first;

    return Scaffold(
      backgroundColor: colors.surface,
      body: Stack(
        children: [
          // Animated background ONLY.
          Positioned.fill(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTapDown: (details) => _updateTouch(details.localPosition),
              onPanUpdate: (details) => _updateTouch(details.localPosition),
              child: AnimatedBuilder(
                animation: _backgroundController,
                builder: (context, child) {
                  return CustomPaint(
                    painter: _WelcomeBackgroundPainter(
                      progress: _backgroundController.value,
                      primary: colors.primary,
                      background: colors.surface,
                      isDark: Theme.of(context).brightness == Brightness.dark,
                      touchPoint: _touchPoint,
                    ),
                    child: const SizedBox.expand(),
                  );
                },
              ),
            ),
          ),

          // Static foreground. It does not use the background animation.
          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) {
                return SingleChildScrollView(
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minHeight: constraints.maxHeight,
                    ),
                    child: Center(
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 460),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 26,
                            vertical: 30,
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              // App logo
                              Container(
                                width: 112,
                                height: 112,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: [
                                      colors.primary.withValues(alpha: 0.75),
                                      colors.primary,
                                    ],
                                    begin: Alignment.topLeft,
                                    end: Alignment.bottomRight,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: colors.primary.withValues(
                                        alpha: 0.28,
                                      ),
                                      blurRadius: 28,
                                      offset: const Offset(0, 10),
                                    ),
                                  ],
                                ),
                                child: Icon(
                                  Icons.auto_stories_rounded,
                                  size: 56,
                                  color: colors.onPrimary,
                                ),
                              ),

                              const SizedBox(height: 26),

                              // App name
                              Text(
                                'BetaMezmur',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 32,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.7,
                                  color: colors.onSurface,
                                ),
                              ),

                              const SizedBox(height: 12),

                              // Welcome message
                              Text(
                                userName.isNotEmpty
                                    ? (isOromo
                                          ? 'Baga nagaan dhuftan, $userName!'
                                          : 'እንኳን ደህና መጡ፣ $userName!')
                                    : (isOromo
                                          ? 'Baga nagaan dhuftan!'
                                          : 'እንኳን ወደ ቤተመዝሙር ደህና መጡ!'),
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 20,
                                  fontWeight: FontWeight.w700,
                                  color: colors.primary,
                                ),
                              ),

                              const SizedBox(height: 10),

                              Text(
                                isOromo
                                    ? 'Faarfannaa keessan waliin guddadhaa.'
                                    : 'በመዝሙር የመንፈሳዊ ሕይወትዎን ያበልጽጉ።',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 14,
                                  height: 1.5,
                                  color: colors.onSurfaceVariant,
                                ),
                              ),

                              const SizedBox(height: 30),

                              // Scripture card
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.all(22),
                                decoration: BoxDecoration(
                                  color: colors.surfaceContainerLow.withValues(
                                    alpha: 0.94,
                                  ),
                                  borderRadius: BorderRadius.circular(24),
                                  border: Border.all(
                                    color: colors.outlineVariant,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: colors.shadow.withValues(
                                        alpha: 0.07,
                                      ),
                                      blurRadius: 20,
                                      offset: const Offset(0, 8),
                                    ),
                                  ],
                                ),
                                child: Column(
                                  children: [
                                    Icon(
                                      Icons.format_quote_rounded,
                                      color: colors.primary,
                                      size: 32,
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      isOromo
                                          ? '«Faarfannaa fi galataan, faaruu hafuuraatiinis garaa keessaniin Waaqayyoof faarfadhaa.»'
                                          : '«በመዝሙርና በዝማሬ በመንፈሳዊም ቅኔ እርስ በርሳችሁ ተነጋገሩ፤ ለጌታ በልባችሁ ተቀኙና ዘምሩ።»',
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        fontSize: 14,
                                        height: 1.8,
                                        fontStyle: FontStyle.italic,
                                        color: colors.onSurface,
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      isOromo
                                          ? '— Qolosaayis 3:16'
                                          : '— ቆላስይስ 3:16',
                                      style: TextStyle(
                                        fontSize: 13,
                                        fontWeight: FontWeight.w700,
                                        color: colors.primary,
                                      ),
                                    ),
                                    const SizedBox(height: 18),
                                    Divider(color: colors.outlineVariant),
                                    const SizedBox(height: 14),
                                    Text(
                                      isOromo
                                          ? 'Faarfannaawwan Ortodoksii Tawaahidoo bakka tokkotti argadhu.'
                                          : 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ መዝሙራትን በአንድ ቦታ ያግኙ።',
                                      textAlign: TextAlign.center,
                                      style: TextStyle(
                                        fontSize: 13,
                                        height: 1.6,
                                        color: colors.onSurfaceVariant,
                                      ),
                                    ),
                                  ],
                                ),
                              ),

                              const SizedBox(height: 34),

                              // Continue button - no arrow
                              SizedBox(
                                width: double.infinity,
                                height: 56,
                                child: FilledButton(
                                  onPressed: _isContinuing ? null : _onContinue,
                                  style: FilledButton.styleFrom(
                                    backgroundColor: colors.primary,
                                    foregroundColor: colors.onPrimary,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(17),
                                    ),
                                  ),
                                  child: _isContinuing
                                      ? SizedBox(
                                          width: 23,
                                          height: 23,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2.5,
                                            color: colors.onPrimary,
                                          ),
                                        )
                                      : Text(
                                          isOromo ? 'Itti Fufi' : 'ቀጥል',
                                          style: const TextStyle(
                                            fontSize: 17,
                                            fontWeight: FontWeight.bold,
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
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

// Animated background painter
class _WelcomeBackgroundPainter extends CustomPainter {
  final double progress;
  final Color primary;
  final Color background;
  final bool isDark;
  final Offset? touchPoint;

  const _WelcomeBackgroundPainter({
    required this.progress,
    required this.primary,
    required this.background,
    required this.isDark,
    required this.touchPoint,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    final time = progress * math.pi * 2;

    // Soft background gradient
    final backgroundPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [
          background,
          Color.lerp(background, primary, isDark ? 0.13 : 0.055)!,
          background,
        ],
        stops: const [0, 0.55, 1],
      ).createShader(rect);

    canvas.drawRect(rect, backgroundPaint);

    // Slowly floating glowing orbs
    _drawGlow(
      canvas,
      Offset(
        size.width * (0.12 + 0.07 * math.sin(time)),
        size.height * (0.18 + 0.08 * math.cos(time)),
      ),
      size.width * 0.48,
      primary,
      isDark ? 0.20 : 0.12,
    );

    _drawGlow(
      canvas,
      Offset(
        size.width * (0.88 + 0.06 * math.cos(time + 1.5)),
        size.height * (0.76 + 0.07 * math.sin(time + 1.5)),
      ),
      size.width * 0.55,
      primary,
      isDark ? 0.17 : 0.10,
    );

    // Moving flowing light waves
    for (int wave = 0; wave < 3; wave++) {
      final path = Path();
      final baseY = size.height * (0.28 + wave * 0.22);
      final movement = time + wave * 1.5;

      path.moveTo(0, baseY);

      path.cubicTo(
        size.width * 0.3,
        baseY + 35 * math.sin(movement),
        size.width * 0.65,
        baseY - 45 * math.cos(movement),
        size.width,
        baseY + 20 * math.sin(movement + 1),
      );

      final wavePaint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4
        ..color = primary.withValues(alpha: isDark ? 0.10 : 0.07);

      canvas.drawPath(path, wavePaint);
    }

    // Floating light particles
    for (int i = 0; i < 26; i++) {
      final seed = i * 2.399;
      final x = (0.5 + 0.43 * math.sin(seed + time * 0.55)) * size.width;
      final y = (0.5 + 0.43 * math.cos(seed * 1.3 + time * 0.7)) * size.height;

      final radius = 1.5 + (i % 4) * 0.65;
      final opacity = 0.18 + 0.22 * (0.5 + 0.5 * math.sin(time + seed));

      canvas.drawCircle(
        Offset(x, y),
        radius,
        Paint()..color = primary.withValues(alpha: opacity),
      );
    }

    // Interactive glow where the user touches
    if (touchPoint != null) {
      _drawGlow(canvas, touchPoint!, 170, primary, isDark ? 0.25 : 0.18);

      canvas.drawCircle(
        touchPoint!,
        9,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.5
          ..color = primary.withValues(alpha: 0.35),
      );
    }
  }

  void _drawGlow(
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
          color.withValues(alpha: opacity * 0.35),
          color.withValues(alpha: 0),
        ],
      ).createShader(Rect.fromCircle(center: center, radius: radius));

    canvas.drawCircle(center, radius, paint);
  }

  @override
  bool shouldRepaint(covariant _WelcomeBackgroundPainter oldDelegate) {
    return oldDelegate.progress != progress ||
        oldDelegate.primary != primary ||
        oldDelegate.background != background ||
        oldDelegate.isDark != isDark ||
        oldDelegate.touchPoint != touchPoint;
  }
}
