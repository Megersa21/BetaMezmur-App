import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../constants/app_languages.dart';
import '../constants/language_provider.dart';
import '../theme/app_colors.dart';

class AppBottomNavBar extends ConsumerWidget {
  final int currentIndex;

  const AppBottomNavBar({super.key, required this.currentIndex});

  void _onTap(BuildContext context, int index) {
    if (index == currentIndex) return;

    switch (index) {
      case 0:
        context.go('/home');
        break;
      case 1:
        context.go('/categories');
        break;
      case 2:
        context.go('/favorites');
        break;
      case 3:
        context.go('/profile');
        break;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(
          top: BorderSide(color: AppColors.lightBorder, width: 1),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 10,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: NavigationBar(
        selectedIndex: currentIndex,
        onDestinationSelected: (index) => _onTap(context, index),
        backgroundColor: Colors.white,
        indicatorColor: AppColors.primaryLight,
        elevation: 0,
        height: 64,
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.home_outlined, color: AppColors.lightText),
            selectedIcon: const Icon(
              Icons.home_rounded,
              color: AppColors.primary,
            ),
            label: isOromo ? 'Mana' : 'ዋና ገጽ',
          ),
          NavigationDestination(
            icon: const Icon(
              Icons.grid_view_outlined,
              color: AppColors.lightText,
            ),
            selectedIcon: const Icon(
              Icons.grid_view_rounded,
              color: AppColors.primary,
            ),
            label: isOromo ? 'Ramaddii' : 'ምድቦች',
          ),
          NavigationDestination(
            icon: const Icon(
              Icons.favorite_border_rounded,
              color: AppColors.lightText,
            ),
            selectedIcon: const Icon(
              Icons.favorite_rounded,
              color: AppColors.primary,
            ),
            label: isOromo ? 'Jaallataman' : 'የተወደዱ',
          ),
          NavigationDestination(
            icon: const Icon(
              Icons.person_outline_rounded,
              color: AppColors.lightText,
            ),
            selectedIcon: const Icon(
              Icons.person_rounded,
              color: AppColors.primary,
            ),
            label: isOromo ? 'Piroofaayilii' : 'መገለጫ',
          ),
        ],
      ),
    );
  }
}
