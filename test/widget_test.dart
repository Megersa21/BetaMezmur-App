import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:betamezmur/main.dart';

void main() {
  testWidgets('BetaMezmur app starts successfully', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: BetaMezmurApp()));

    expect(find.byType(BetaMezmurApp), findsOneWidget);
  });
}
