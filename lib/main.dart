import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'core/theme/theme_provider.dart';
import 'features/onboarding/data/auth_demo_provider.dart';
import 'features/notes/data/local/app_database_provider.dart';

void main() {
  runApp(const ProviderScope(child: BetaMezmurApp()));
}

class BetaMezmurApp extends ConsumerStatefulWidget {
  const BetaMezmurApp({super.key});

  @override
  ConsumerState<BetaMezmurApp> createState() => _BetaMezmurAppState();
}

class _BetaMezmurAppState extends ConsumerState<BetaMezmurApp> {
  final _routerRefresh = _RouterRefreshNotifier();

  late final ProviderSubscription<UserAuthState> _authSubscription;
  late final router = createAppRouter(ref, refreshListenable: _routerRefresh);

  @override
  void initState() {
    super.initState();

    _authSubscription = ref.listenManual<UserAuthState>(authDemoProvider, (
      previous,
      next,
    ) {
      _routerRefresh.refresh();
    });

    // Initialize Notes database after the first frame.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;

      try {
        ref.read(appDatabaseProvider);
      } catch (error, stackTrace) {
        debugPrint('Notes database initialization failed: $error');
        debugPrintStack(stackTrace: stackTrace);
      }
    });
  }

  @override
  void dispose() {
    _authSubscription.close();
    router.dispose();
    _routerRefresh.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final themeMode = ref.watch(themeProvider);

    return MaterialApp.router(
      title: 'BetaMezmur',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      darkTheme: AppTheme.darkTheme,
      themeMode: themeMode,
      routerConfig: router,
    );
  }
}

class _RouterRefreshNotifier extends ChangeNotifier {
  void refresh() {
    notifyListeners();
  }
}
