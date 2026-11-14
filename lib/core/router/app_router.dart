import 'package:go_router/go_router.dart';

import '../../features/categories/presentation/catagories_screen.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/mezmur/presentation/category_hymns_screen.dart';
import '../../features/mezmur/presentation/hymn_reader_screen.dart';
import '../../features/onboarding/presentation/language_selection_screen.dart';
import '../../features/onboarding/presentation/registration_screen.dart';
import '../../features/onboarding/presentation/welcome_screen.dart';

final appRouter = GoRouter(
  initialLocation: '/register',
  routes: [
    GoRoute(
      path: '/register',
      name: 'register',
      builder: (context, state) => const RegistrationScreen(),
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
      path: '/',
      redirect: (context, state) => '/home',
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
        return HymnReaderScreen(hymnId: hymnId);
      },
    ),
  ],
);
