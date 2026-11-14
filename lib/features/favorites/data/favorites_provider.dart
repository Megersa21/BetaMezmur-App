import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final favoriteHymnsProvider =
    NotifierProvider<FavoriteHymnsNotifier, Set<String>>(
      FavoriteHymnsNotifier.new,
    );

class FavoriteHymnsNotifier extends Notifier<Set<String>> {
  static const String _key = 'favorite_hymn_ids';

  @override
  Set<String> build() {
    _loadFavorites();
    return <String>{};
  }

  Future<void> _loadFavorites() async {
    final prefs = await SharedPreferences.getInstance();
    final list = prefs.getStringList(_key) ?? [];

    if (!ref.mounted) return;

    state = list.toSet();
  }

  Future<bool> toggleFavorite(String hymnId) async {
    final current = Set<String>.from(state);

    final bool added;

    if (current.contains(hymnId)) {
      current.remove(hymnId);
      added = false;
    } else {
      current.add(hymnId);
      added = true;
    }

    final prefs = await SharedPreferences.getInstance();

    await prefs.setStringList(_key, current.toList());

    state = current;

    return added;
  }

  bool isFavorite(String hymnId) {
    return state.contains(hymnId);
  }
}
