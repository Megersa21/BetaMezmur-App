import 'package:go_router/go_router.dart';

import '../../features/home/presentation/home_screen.dart';
import '../../features/categories/presentation/catagories_screen.dart';
import '../../features/mezmur/presentation/category_hymns_screen.dart';

final appRouter = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(
      path: '/',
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
        final categoryId = state.pathParameters['categoryId']!;

        return CategoryHymnsScreen(categoryId: categoryId);
      },
    ),
  ],
);
