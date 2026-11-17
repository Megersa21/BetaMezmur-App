import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../domain/mock_hymns_data.dart';

class DailyHymns {
  final HymnItem morningHymn;
  final HymnItem eveningHymn;
  final DateTime date;

  const DailyHymns({
    required this.morningHymn,
    required this.eveningHymn,
    required this.date,
  });
}

/// Returns the same morning and evening hymns for a given calendar date.
DailyHymns dailyHymnsForDate(DateTime date) {
  final hymns = MockHymnsData.hymns;

  if (hymns.length < 2) {
    throw StateError('At least two hymns are required for Daily Hymn.');
  }

  final selectedDate = DateTime(date.year, date.month, date.day);

  final dayNumber = DateTime.utc(
    selectedDate.year,
    selectedDate.month,
    selectedDate.day,
  ).difference(DateTime.utc(2026, 1, 1)).inDays;

  final morningIndex = dayNumber % hymns.length;
  final eveningIndex = (morningIndex + 1) % hymns.length;

  return DailyHymns(
    morningHymn: hymns[morningIndex],
    eveningHymn: hymns[eveningIndex],
    date: selectedDate,
  );
}

final dailyHymnsProvider = Provider<DailyHymns>((ref) {
  return dailyHymnsForDate(DateTime.now());
});
