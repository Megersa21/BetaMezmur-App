import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:betamezmur/main.dart';
import 'package:betamezmur/features/home/presentation/home_screen.dart';
import 'package:betamezmur/features/mezmur/presentation/hymn_reader_screen.dart';

void main() {
  testWidgets('BetaMezmur app starts and shows HomeScreen with language buttons and nav bar', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: BetaMezmurApp()));
    await tester.pumpAndSettle();

    expect(find.byType(BetaMezmurApp), findsOneWidget);
    expect(find.byType(HomeScreen), findsOneWidget);
    expect(find.text('BetaMezmur'), findsOneWidget);
    expect(find.text('አማርኛ'), findsWidgets);
    expect(find.text('Afaan Oromoo'), findsWidgets);
    expect(find.byType(NavigationBar), findsOneWidget);
  });

  testWidgets('HymnReaderScreen renders lyrics, font controls, downloader and side menu', (tester) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: MaterialApp(
          home: HymnReaderScreen(hymnId: 'mary-1'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Verify header, font controls, downloader icon, and side-menu button
    expect(find.text('A-'), findsOneWidget);
    expect(find.text('A+'), findsOneWidget);
    expect(find.byIcon(Icons.format_list_bulleted_rounded), findsOneWidget);
    expect(find.byIcon(Icons.file_download_outlined), findsOneWidget);
    expect(find.byType(SelectableText), findsOneWidget);
  });
}
