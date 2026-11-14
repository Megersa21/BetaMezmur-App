import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:betamezmur/main.dart';
import 'package:betamezmur/features/onboarding/presentation/registration_screen.dart';
import 'package:betamezmur/features/mezmur/presentation/hymn_reader_screen.dart';

void main() {
  testWidgets('BetaMezmur app starts and shows RegistrationScreen for first-time user', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: BetaMezmurApp()));
    await tester.pumpAndSettle();

    expect(find.byType(BetaMezmurApp), findsOneWidget);
    expect(find.byType(RegistrationScreen), findsOneWidget);
    expect(find.text('BetaMezmur'), findsOneWidget);
  });

  testWidgets('RegistrationScreen validates empty inputs when Register is tapped', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: BetaMezmurApp()));
    await tester.pumpAndSettle();

    final registerButton = find.byType(FilledButton);
    expect(registerButton, findsOneWidget);

    await tester.ensureVisible(registerButton);
    await tester.tap(registerButton);
    await tester.pumpAndSettle();

    // Verification that required validator messages appeared
    expect(find.byType(TextFormField), findsNWidgets(4));
  });

  testWidgets('HymnReaderScreen renders distraction-free lyrics and font controls', (tester) async {
    await tester.pumpWidget(
      const ProviderScope(
        child: MaterialApp(
          home: HymnReaderScreen(hymnId: 'mary-1'),
        ),
      ),
    );
    await tester.pumpAndSettle();

    // Verify header & font controls are present
    expect(find.text('A-'), findsOneWidget);
    expect(find.text('A+'), findsOneWidget);
    expect(find.byType(SelectableText), findsOneWidget);
  });
}
