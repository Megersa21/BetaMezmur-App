import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:betamezmur/core/constants/app_languages.dart';
import 'package:betamezmur/core/constants/language_provider.dart';
import 'package:betamezmur/features/favorites/data/favorites_provider.dart';
import 'package:betamezmur/features/home/data/home_display_settings_provider.dart';
import 'package:betamezmur/features/home/presentation/home_screen.dart';
import 'package:betamezmur/features/mezmur/data/daily_hymn_provider.dart';
import 'package:betamezmur/features/mezmur/data/reading_preferences_provider.dart';
import 'package:betamezmur/features/mezmur/data/recent_hymns_provider.dart';
import 'package:betamezmur/features/mezmur/domain/content_models.dart';
import 'package:betamezmur/features/mezmur/presentation/hymn_reader_screen.dart';
import 'package:betamezmur/features/mezmur/providers/content_all_hymns_provider.dart';
import 'package:betamezmur/features/mezmur/providers/content_favorite_hymns_provider.dart';
import 'package:betamezmur/features/mezmur/providers/content_reader_provider.dart';

class TestLanguageNotifier extends LanguageNotifier {
  @override
  AppLanguage build() => AppLanguage.oromo;
}

class TestFavoriteHymnsNotifier extends FavoriteHymnsNotifier {
  @override
  Set<String> build() => <String>{};
}

class TestReadingPreferencesNotifier extends ReadingPreferencesNotifier {
  @override
  ReadingPreferences build() => ReadingPreferencesNotifier.defaultPreferences;
}

class TestRecentHymnsNotifier extends RecentHymnsNotifier {
  @override
  List<String> build() => [];

  @override
  Future<void> addRecentHymn(String hymnId) async {}
}

class TestHomeDisplaySettingsNotifier extends HomeDisplaySettingsNotifier {
  @override
  HomeDisplaySettings build() => const HomeDisplaySettings();
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
  });

  testWidgets(
    'HomeScreen displays its title, language choices and bottom navigation',
    (tester) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            languageProvider.overrideWith(TestLanguageNotifier.new),
            dailyHymnsProvider.overrideWith((ref) async => null),
            contentAllHymnsProvider.overrideWith((ref) async => <HymnItem>[]),
            homeDisplaySettingsProvider.overrideWith(
              TestHomeDisplaySettingsNotifier.new,
            ),
            recentHymnsProvider.overrideWith(TestRecentHymnsNotifier.new),
          ],
          child: const MaterialApp(home: HomeScreen()),
        ),
      );

      await tester.pump();

      expect(find.byType(HomeScreen), findsOneWidget);
      expect(find.text('BetaMezmur'), findsWidgets);
      expect(find.byType(Text), findsWidgets);
      expect(find.text('Afaan Oromoo'), findsWidgets);
      expect(find.byType(NavigationBar), findsOneWidget);
    },
  );

  testWidgets(
    'HymnReaderScreen renders lyrics, font controls, downloader and side menu',
    (tester) async {
      const testHymn = HymnItem(
        id: 'mary-1',
        categoryId: 'test-category',
        hymnNumber: 1,
        amharicTitle: 'Test Amharic Hymn',
        oromoTitle: 'Test Afaan Oromoo Hymn',
        amharicLyrics: 'Test Amharic lyrics',
        oromoLyrics: 'Test Afaan Oromoo lyrics',
      );

      const testReaderData = ReaderHymnData(
        hymn: testHymn,
        category: null,
        categoryHymns: [testHymn],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            contentReaderProvider('mary-1')
                .overrideWith((ref) async => testReaderData),
            contentFavoriteHymnsProvider.overrideWith(
              (ref) async => <HymnItem>[],
            ),
            favoriteHymnsProvider.overrideWith(TestFavoriteHymnsNotifier.new),
            readingPreferencesProvider.overrideWith(
              TestReadingPreferencesNotifier.new,
            ),
            recentHymnsProvider.overrideWith(TestRecentHymnsNotifier.new),
            languageProvider.overrideWith(TestLanguageNotifier.new),
          ],
          child: const MaterialApp(home: HymnReaderScreen(hymnId: 'mary-1')),
        ),
      );

      for (var i = 0; i < 10; i++) {
        await tester.pump(const Duration(milliseconds: 100));

        if (find.byType(SelectableText).evaluate().isNotEmpty) {
          break;
        }
      }

      expect(find.text('A-'), findsOneWidget);
      expect(find.text('A+'), findsOneWidget);
      expect(find.byIcon(Icons.format_list_bulleted_rounded), findsOneWidget);
      expect(find.byIcon(Icons.file_download_outlined), findsOneWidget);
      expect(find.byType(SelectableText), findsOneWidget);
    },
  );
}
