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

      // Wait until anonymous registration initialization completes.
      if (!auth.isInitialized) {
        if (currentPath == '/splash') return null;
        return '/splash';
      }

      // Users must complete anonymous registration before accessing content.
      if (!auth.isRegistered) {
        if (currentPath == '/register' ||
            currentPath == '/login' ||
            currentPath == '/forgot-password') {
          return null;
        }
        return '/register';
      }

      // After registration, begin at the Welcome screen.
      if (currentPath == '/splash' || currentPath == '/register') {
        return '/welcome';
      }

      // Registered users can access the remaining app routes.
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

class _SplashRedirect extends StatelessWidget {
  const _SplashRedirect();

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Color(0xFFF1EFF4),
      body: Center(child: CircularProgressIndicator(color: Color(0xFF9781B4))),
    );
  }
}
