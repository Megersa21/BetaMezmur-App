import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

final downloadedHymnsProvider =
    NotifierProvider<DownloadedHymnsNotifier, Set<String>>(
  DownloadedHymnsNotifier.new,
);

class DownloadedHymnsNotifier extends Notifier<Set<String>> {
  static const String _key = 'downloaded_hymn_ids';

  @override
  Set<String> build() {
    _loadDownloads();
    return <String>{};
  }

  Future<void> _loadDownloads() async {
    final prefs = await SharedPreferences.getInstance();
    final list = prefs.getStringList(_key) ?? [];
    if (!ref.mounted) return;
    state = list.toSet();
  }

  Future<bool> toggleDownload(String hymnId) async {
    final prefs = await SharedPreferences.getInstance();
    final current = Set<String>.from(state);
    bool added = false;

    if (current.contains(hymnId)) {
      current.remove(hymnId);
      added = false;
    } else {
      current.add(hymnId);
      added = true;
    }

    await prefs.setStringList(_key, current.toList());
    state = current;
    return added;
  }

  bool isDownloaded(String hymnId) {
    return state.contains(hymnId);
  }
}
