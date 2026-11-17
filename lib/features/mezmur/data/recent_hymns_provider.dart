import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final recentHymnsEnabledProvider =
    NotifierProvider<RecentHymnsEnabledNotifier, bool>(
      RecentHymnsEnabledNotifier.new,
    );

class RecentHymnsEnabledNotifier extends Notifier<bool> {
  static const String _storageKey = 'recent_hymns_enabled';

  @override
  bool build() {
    _loadPreference();
    return false;
  }

  Future<void> _loadPreference() async {
    final preferences = await SharedPreferences.getInstance();

    if (!ref.mounted) return;

    state = preferences.getBool(_storageKey) ?? false;
  }

  Future<void> setEnabled(bool enabled) async {
    state = enabled;

    final preferences = await SharedPreferences.getInstance();
    await preferences.setBool(_storageKey, enabled);
  }
}

final recentHymnsProvider = NotifierProvider<RecentHymnsNotifier, List<String>>(
  RecentHymnsNotifier.new,
);

class RecentHymnsNotifier extends Notifier<List<String>> {
  static const String _storageKey = 'recently_read_hymns';
  static const int _maxRecentHymns = 10;

  bool _userUpdatedHistory = false;

  @override
  List<String> build() {
    _loadRecentHymns();
    return [];
  }

  Future<void> _loadRecentHymns() async {
    final preferences = await SharedPreferences.getInstance();

    if (!ref.mounted || _userUpdatedHistory) return;

    state = preferences.getStringList(_storageKey) ?? [];
  }

  Future<void> addRecentHymn(String hymnId) async {
    final preferences = await SharedPreferences.getInstance();

    // Check the saved setting to avoid an initialization timing issue.
    final isEnabled = preferences.getBool('recent_hymns_enabled') ?? false;

    if (!isEnabled || !ref.mounted) return;

    _userUpdatedHistory = true;

    final updatedHistory = [
      hymnId,
      ...state.where((id) => id != hymnId),
    ].take(_maxRecentHymns).toList();

    state = updatedHistory;

    await preferences.setStringList(_storageKey, updatedHistory);
  }

  Future<void> clearHistory() async {
    _userUpdatedHistory = true;
    state = [];

    final preferences = await SharedPreferences.getInstance();
    await preferences.remove(_storageKey);
  }
}
