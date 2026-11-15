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
        context.go('/notes');
        break;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final destinations = [
      (
        Icons.home_outlined,
        Icons.home_rounded,
        isOromo ? 'Mana' : 'ዋና ገጽ',
      ),
      (
        Icons.grid_view_outlined,
        Icons.grid_view_rounded,
        isOromo ? 'Ramaddii' : 'ምድቦች',
      ),
      (
        Icons.favorite_border_rounded,
        Icons.favorite_rounded,
        isOromo ? 'Jaallataman' : 'የተወደዱ',
      ),
      (
        Icons.note_alt_outlined,
        Icons.note_alt_rounded,
        isOromo ? 'Yaadannoo' : 'ማስታወሻ',
      ),
    ];

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        border: const Border(
          top: BorderSide(
            color: AppColors.lightBorder,
            width: 1,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 12,
            offset: const Offset(0, -3),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: NavigationBarTheme(
          data: NavigationBarThemeData(
            height: 72,
            backgroundColor: Colors.white,
            indicatorColor: AppColors.primary.withValues(alpha: 0.12),
            elevation: 0,
            labelBehavior:
                NavigationDestinationLabelBehavior.alwaysShow,
            iconTheme:
                WidgetStateProperty.resolveWith<IconThemeData>((states) {
              if (states.contains(WidgetState.selected)) {
                return const IconThemeData(
                  color: AppColors.primary,
                  size: 23,
                );
              }

              return const IconThemeData(
                color: AppColors.lightText,
                size: 22,
              );
            }),
            labelTextStyle:
                WidgetStateProperty.resolveWith<TextStyle>((states) {
              final selected = states.contains(WidgetState.selected);

              return TextStyle(
                color: selected
                    ? AppColors.primary
                    : AppColors.lightText,
                fontSize: 11,
                fontWeight:
                    selected ? FontWeight.w700 : FontWeight.w500,
                height: 1.2,
              );
            }),
          ),
          child: NavigationBar(
            selectedIndex: currentIndex.clamp(0, 3),
            onDestinationSelected: (index) => _onTap(context, index),
            destinations: [
              for (final destination in destinations)
                NavigationDestination(
                  icon: Icon(destination.$1),
                  selectedIcon: Icon(destination.$2),
                  label: destination.$3,
                  tooltip: destination.$3,
                ),
            ],
          ),
        ),
      ),
    );
  }
}
