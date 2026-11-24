import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import 'storage_info.dart';

class StorageManagementScreen extends ConsumerStatefulWidget {
  const StorageManagementScreen({super.key});

  @override
  ConsumerState<StorageManagementScreen> createState() =>
      _StorageManagementScreenState();
}

class _StorageManagementScreenState
    extends ConsumerState<StorageManagementScreen> {
  late Future<Map<String, int?>> _storageFuture;

  @override
  void initState() {
    super.initState();
    _refreshStorage();
  }

  void _refreshStorage() {
    _storageFuture = getStorageInfo();
  }

  Future<void> _refresh() async {
    setState(_refreshStorage);
    await _storageFuture;
  }

  String _formatSize(int? bytes) {
    if (bytes == null) return 'Unavailable';

    if (bytes < 1024) return '$bytes B';

    final kb = bytes / 1024;
    if (kb < 1024) return '${kb.toStringAsFixed(2)} KB';

    final mb = kb / 1024;
    if (mb < 1024) return '${mb.toStringAsFixed(2)} MB';

    return '${(mb / 1024).toStringAsFixed(2)} GB';
  }

  Widget _storageTile({
    required IconData icon,
    required String title,
    required String subtitle,
    required int? size,
    required Color color,
  }) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      leading: CircleAvatar(
        backgroundColor: color.withValues(alpha: 0.12),
        child: Icon(icon, color: color),
      ),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(subtitle),
      trailing: Text(
        _formatSize(size),
        style: TextStyle(fontWeight: FontWeight.bold, color: color),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          tooltip: isOromo ? 'Deebi\'i' : 'ተመለስ',
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(isOromo ? 'Bulchiinsa Kuusaa' : 'የማከማቻ አስተዳደር'),
        centerTitle: true,
        actions: [
          IconButton(
            tooltip: isOromo ? 'Haaromsi' : 'አድስ',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: _refresh,
          ),
        ],
      ),
      body: FutureBuilder<Map<String, int?>>(
        future: _storageFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.error_outline_rounded, size: 48),
                    const SizedBox(height: 12),
                    Text(
                      isOromo
                          ? 'Odeeffannoo kuusaa argachuun hin danda\'amne.'
                          : 'የማከማቻ መረጃ ማግኘት አልተቻለም።',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    FilledButton.icon(
                      onPressed: _refresh,
                      icon: const Icon(Icons.refresh),
                      label: Text(isOromo ? 'Irra deebi\'i' : 'እንደገና ሞክር'),
                    ),
                  ],
                ),
              ),
            );
          }

          final data = snapshot.data ?? {};
          final contentSize = data['content'];
          final notesSize = data['notes'];

          final totalSize = contentSize != null && notesSize != null
              ? contentSize + notesSize
              : null;

          return ListView(
            padding: const EdgeInsets.all(18),
            children: [
              const SizedBox(height: 8),
              Icon(Icons.storage_rounded, size: 56, color: colors.primary),
              const SizedBox(height: 12),
              Text(
                isOromo ? 'Kuusaa App' : 'የመተግበሪያ ማከማቻ',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 8),
              Text(
                isOromo
                    ? 'Hammamtaa kuusaa database ilaali.'
                    : 'የመተግበሪያውን የዳታቤዝ ማከማቻ መጠን ይመልከቱ።',
                textAlign: TextAlign.center,
                style: TextStyle(color: colors.onSurfaceVariant),
              ),
              const SizedBox(height: 24),

              Card(
                color: colors.primaryContainer,
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    children: [
                      Icon(
                        Icons.pie_chart_outline_rounded,
                        size: 32,
                        color: colors.onPrimaryContainer,
                      ),
                      const SizedBox(height: 10),
                      Text(
                        isOromo
                            ? 'Waliigala kuusaa database'
                            : 'ጠቅላላ የዳታቤዝ ማከማቻ',
                        style: TextStyle(color: colors.onPrimaryContainer),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _formatSize(totalSize),
                        style: Theme.of(context).textTheme.headlineMedium
                            ?.copyWith(
                              fontWeight: FontWeight.bold,
                              color: colors.onPrimaryContainer,
                            ),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 20),

              Text(
                isOromo ? 'Bal\'ina kuusaa' : 'የማከማቻ ዝርዝር',
                style: Theme.of(context).textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 10),

              Card(
                child: Column(
                  children: [
                    _storageTile(
                      icon: Icons.library_books_outlined,
                      title: isOromo ? 'Kuusaa Faarfannaa' : 'የመዝሙር ዳታቤዝ',
                      subtitle: isOromo
                          ? 'Odeeffannoo faarfannaa'
                          : 'የመዝሙር ይዘት',
                      size: contentSize,
                      color: colors.primary,
                    ),
                    const Divider(height: 1),
                    _storageTile(
                      icon: Icons.note_alt_outlined,
                      title: isOromo ? 'Yaadannoo' : 'ማስታወሻዎች',
                      subtitle: isOromo ? 'Yaadannoo kee' : 'የግል ማስታወሻዎች',
                      size: notesSize,
                      color: colors.secondary,
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 20),

              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.shield_outlined, color: colors.primary),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          isOromo
                              ? 'Faarfannaan buufaman, yaadannoon, jaallatamtoonni fi odeeffannoon herregaa kee ni eegamu. Fuulli kun odeeffannoo kee hin haqu.'
                              : 'የወረዱ መዝሙሮች፣ ማስታወሻዎች፣ ተወዳጆች እና የመለያ መረጃዎችዎ ይጠበቃሉ። ይህ ገጽ የግል መረጃዎን አይሰርዝም።',
                        ),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 12),

              OutlinedButton.icon(
                onPressed: _refresh,
                icon: const Icon(Icons.refresh_rounded),
                label: Text(isOromo ? 'Haaromsi kuusaa' : 'ማከማቻን አድስ'),
              ),

              const SizedBox(height: 12),

              Text(
                isOromo
                    ? 'Hubachiisa: Hammamtaan kun database faayiloota lama qofa agarsiisa.'
                    : 'ማስታወሻ፦ ይህ መለኪያ የሁለቱን ዳታቤዝ ፋይሎች መጠን ብቻ ያሳያል፤ የመተግበሪያውን አጠቃላይ ማከማቻ አይደለም።',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: colors.onSurfaceVariant),
              ),
            ],
          );
        },
      ),
    );
  }
}
