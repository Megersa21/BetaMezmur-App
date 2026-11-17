import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final homeDisplaySettingsProvider =
    NotifierProvider<HomeDisplaySettingsNotifier, HomeDisplaySettings>(
      HomeDisplaySettingsNotifier.new,
    );

class HomeDisplaySettings {
  final bool showDailyHymns;
  final bool showRecentHymns;

  const HomeDisplaySettings({
    this.showDailyHymns = false,
    this.showRecentHymns = false,
  });

  HomeDisplaySettings copyWith({bool? showDailyHymns, bool? showRecentHymns}) {
    return HomeDisplaySettings(
      showDailyHymns: showDailyHymns ?? this.showDailyHymns,
      showRecentHymns: showRecentHymns ?? this.showRecentHymns,
    );
  }
}

class HomeDisplaySettingsNotifier extends Notifier<HomeDisplaySettings> {
  static const String _dailyHymnsKey = 'home_show_daily_hymns';
  static const String _recentHymnsKey = 'home_show_recent_hymns';

  bool _userChangedSettings = false;

  @override
  HomeDisplaySettings build() {
    _loadSavedSettings();
    return const HomeDisplaySettings();
  }

  Future<void> _loadSavedSettings() async {
    final preferences = await SharedPreferences.getInstance();

    if (!ref.mounted || _userChangedSettings) return;

    state = HomeDisplaySettings(
      showDailyHymns: preferences.getBool(_dailyHymnsKey) ?? false,
      showRecentHymns: preferences.getBool(_recentHymnsKey) ?? false,
    );
  }

  Future<void> setDailyHymnsVisible(bool visible) async {
    _userChangedSettings = true;

    state = state.copyWith(showDailyHymns: visible);

    final preferences = await SharedPreferences.getInstance();
    await preferences.setBool(_dailyHymnsKey, visible);
  }

  Future<void> setRecentHymnsVisible(bool visible) async {
    _userChangedSettings = true;

    state = state.copyWith(showRecentHymns: visible);

    final preferences = await SharedPreferences.getInstance();
    await preferences.setBool(_recentHymnsKey, visible);
  }
}
