import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../features/settings/presentation/edit_profile_screen.dart';
import '../../features/settings/presentation/about_screen.dart';
import '../../features/settings/presentation/help_feedback_screen.dart';

import '../../features/categories/presentation/catagories_screen.dart';
import '../../features/downloads/presentation/downloads_screen.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/mezmur/presentation/category_hymns_screen.dart';
import '../../features/mezmur/presentation/hymn_reader_screen.dart';
import '../../features/onboarding/data/auth_demo_provider.dart';
import '../../features/onboarding/presentation/language_selection_screen.dart';
import '../../features/onboarding/presentation/registration_screen.dart';
import '../../features/onboarding/presentation/welcome_screen.dart';
import '../../features/favorites/presentation/favorites_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/notes/presentation/screens/notes_screen.dart';
import '../../features/settings/presentation/settings_screen.dart';
import '../../features/onboarding/presentation/login_screen.dart';
import '../../features/onboarding/presentation/forgot_password_screen.dart';

GoRouter createAppRouter(
  WidgetRef ref, {
  required Listenable refreshListenable,
}) {
  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: refreshListenable,

    redirect: (context, state) {
      final auth = ref.read(authDemoProvider);
      final currentPath = state.matchedLocation;

      debugPrint(
        'ROUTER: path=$currentPath, '
        'registered=${auth.isRegistered}, '
        'initialized=${auth.isInitialized}',
      );

      // Keep the splash visible while authentication initializes.
      if (!auth.isInitialized) {
        if (currentPath == '/splash') return null;
        return '/splash';
      }

      // The splash screen controls navigation after its animation.
      if (currentPath == '/splash') return null;

      // Users must register before accessing app content.
      if (!auth.isRegistered) {
        if (currentPath == '/register' ||
            currentPath == '/login' ||
            currentPath == '/forgot-password') {
          return null;
        }

        return '/register';
      }

      // Preserve the existing registered-user welcome flow.
      if (currentPath == '/register') {
        return '/welcome';
      }

      return null;
    },

    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const _SplashRedirect(),
      ),

      GoRoute(path: '/', redirect: (context, state) => '/home'),

      GoRoute(
        path: '/register',
        name: 'register',
        builder: (context, state) => const RegistrationScreen(),
      ),

      GoRoute(
        path: '/login',
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),

      GoRoute(
        path: '/forgot-password',
        name: 'forgot-password',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),

      GoRoute(
        path: '/welcome',
        name: 'welcome',
        builder: (context, state) => const WelcomeScreen(),
      ),

      GoRoute(
        path: '/language',
        name: 'language',
        builder: (context, state) => const LanguageSelectionScreen(),
      ),

      GoRoute(
        path: '/home',
        name: 'home',
        builder: (context, state) => const HomeScreen(),
      ),

      GoRoute(
        path: '/categories',
        name: 'categories',
        builder: (context, state) => const CategoriesScreen(),
      ),

      GoRoute(
        path: '/categories/:categoryId',
        name: 'category-hymns',
        builder: (context, state) {
          final categoryId = state.pathParameters['categoryId'] ?? 'st-mary';

          return CategoryHymnsScreen(categoryId: categoryId);
        },
      ),

      GoRoute(
        path: '/hymn/:hymnId',
        name: 'hymn-reader',
        builder: (context, state) {
          final hymnId = state.pathParameters['hymnId'] ?? 'mary-1';

          return HymnReaderScreen(
            hymnId: hymnId,
            openedFromFavorites: state.extra == true,
          );
        },
      ),

      GoRoute(
        path: '/favorites',
        name: 'favorites',
        builder: (context, state) => const FavoritesScreen(),
      ),

      GoRoute(
        path: '/notes',
        name: 'notes',
        builder: (context, state) => const NotesScreen(),
      ),

      GoRoute(
        path: '/profile',
        name: 'profile',
        builder: (context, state) => const ProfileScreen(),
      ),

      GoRoute(
        path: '/edit-profile',
        name: 'edit-profile',
        builder: (context, state) => const EditProfileScreen(),
      ),

      GoRoute(
        path: '/settings',
        name: 'settings',
        builder: (context, state) => const SettingsScreen(),
      ),

      GoRoute(
        path: '/help',
        name: 'help',
        builder: (context, state) => const HelpFeedbackScreen(),
      ),

      GoRoute(
        path: '/about',
        name: 'about',
        builder: (context, state) => const AboutScreen(),
      ),

      GoRoute(
        path: '/downloads',
        name: 'downloads',
        builder: (context, state) => const DownloadsScreen(),
      ),
    ],
  );
}

class _SplashRedirect extends ConsumerStatefulWidget {
  const _SplashRedirect();

  @override
  ConsumerState<_SplashRedirect> createState() => _SplashRedirectState();
}

class _SplashRedirectState extends ConsumerState<_SplashRedirect>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  late final Animation<double> _textOpacity;
  late final Animation<double> _textScale;
  late final Animation<double> _shimmer;

  bool _navigationScheduled = false;

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1000),
    );

    _textOpacity = CurvedAnimation(
      parent: _controller,
      curve: const Interval(0.0, 0.7, curve: Curves.easeOut),
    );

    _textScale = Tween<double>(begin: 0.94, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.0, 0.85, curve: Curves.easeOutCubic),
      ),
    );

    _shimmer = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.2, 1.0, curve: Curves.easeInOut),
      ),
    );

    _controller.addStatusListener((status) {
      if (status == AnimationStatus.completed) {
        _tryNavigate();
      }
    });

    _controller.forward();
  }

  void _tryNavigate() {
    if (!mounted || !_controller.isCompleted || _navigationScheduled) {
      return;
    }

    final auth = ref.read(authDemoProvider);

    if (!auth.isInitialized) return;

    _navigationScheduled = true;

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;

      final latestAuth = ref.read(authDemoProvider);

      if (!latestAuth.isInitialized) {
        _navigationScheduled = false;
        return;
      }

      if (latestAuth.isRegistered) {
        context.go('/welcome');
      } else {
        context.go('/register');
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authDemoProvider);

    // If authentication finishes after the animation,
    // navigate as soon as both are ready.
    if (auth.isInitialized && _controller.isCompleted) {
      _tryNavigate();
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF1EFF4),
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Existing app icon: unchanged and not animated.
            Image.asset(
              'lib/assets/branding/betamezmur_symbol_transparent.png',
              width: 140,
              height: 140,
              fit: BoxFit.contain,
            ),

            const SizedBox(height: 18),

            // Only the BetaMezmur name is animated.
            AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                return FadeTransition(
                  opacity: _textOpacity,
                  child: ScaleTransition(
                    scale: _textScale,
                    child: ShaderMask(
                      blendMode: BlendMode.srcIn,
                      shaderCallback: (bounds) {
                        final shift = _shimmer.value * 2.0;

                        return LinearGradient(
                          begin: Alignment(-1.5 + shift, 0),
                          end: Alignment(-0.5 + shift, 0),
                          colors: const [
                            Color(0xFF9781B4),
                            Color(0xFF9781B4),
                            Color(0xFFFFFFFF),
                            Color(0xFF9781B4),
                            Color(0xFF9781B4),
                          ],
                          stops: const [0.0, 0.35, 0.5, 0.65, 1.0],
                        ).createShader(bounds);
                      },
                      child: child,
                    ),
                  ),
                );
              },
              child: const Text(
                'BetaMezmur',
                style: TextStyle(
                  color: Color(0xFF9781B4),
                  fontSize: 27,
                  fontWeight: FontWeight.bold,
                  letterSpacing: 0.6,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
