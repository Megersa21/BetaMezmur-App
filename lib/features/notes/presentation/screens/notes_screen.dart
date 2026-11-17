import 'dart:async';

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import 'package:share_plus/share_plus.dart';

import '../../../../core/constants/app_languages.dart';
import '../../../../core/constants/language_provider.dart';
import '../../../../core/theme/app_colors.dart';
import '../../../../core/widgets/app_bottom_nav_bar.dart';
import '../../data/local/app_database.dart';
import '../../data/local/app_database_provider.dart';

class NotesScreen extends ConsumerStatefulWidget {
  const NotesScreen({super.key});

  @override
  ConsumerState<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends ConsumerState<NotesScreen> {
  final TextEditingController _searchController = TextEditingController();

  late final Stream<List<Note>> _notesStream;

  bool _isSearching = false;

  @override
  void initState() {
    super.initState();

    _notesStream = ref.read(appDatabaseProvider).watchAllNotes();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<int> _saveNoteToDatabase(
    String title,
    String content,
    int? noteId,
  ) async {
    final database = ref.read(appDatabaseProvider);

    if (noteId == null) {
      return database.insertNote(title: title, content: content);
    }

    await database.updateNote(id: noteId, title: title, content: content);
    return noteId;
  }

  Future<void> _openEditor({Note? note}) async {
    await Navigator.push<void>(
      context,
      MaterialPageRoute(
        builder: (_) =>
            NoteEditorScreen(note: note, onSave: _saveNoteToDatabase),
      ),
    );
  }

  Future<bool> _deleteNote(Note note) async {
    final language = ref.read(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        final colors = Theme.of(dialogContext).colorScheme;

        return AlertDialog(
          title: Text(isOromo ? 'Yaadannoo haquu?' : 'ማስታወሻውን ይሰረዝ?'),
          content: Text(
            isOromo
                ? 'Yaadannoo kana haquu akka barbaaddu mirkaneessi.'
                : 'ይህን ማስታወሻ ማጥፋት እንደሚፈልጉ ያረጋግጡ።',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, false),
              child: Text(isOromo ? 'Dhiisi' : 'ይቅር'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(dialogContext, true),
              child: Text(
                isOromo ? 'Haqi' : 'ሰርዝ',
                style: TextStyle(color: colors.error),
              ),
            ),
          ],
        );
      },
    );

    if (confirmed != true || !mounted) {
      return false;
    }

    await ref.read(appDatabaseProvider).deleteNote(note.id);
    return true;
  }

  Future<void> _openReader(Note note) async {
    await Navigator.push<void>(
      context,
      MaterialPageRoute(
        builder: (_) => NoteReaderScreen(
          initialNote: note,
          onEdit: (selectedNote) => _openEditor(note: selectedNote),
          onDelete: _deleteNote,
        ),
      ),
    );
  }

  String _formatDate(DateTime date) {
    final local = date.toLocal();

    return '${local.day.toString().padLeft(2, '0')}/'
        '${local.month.toString().padLeft(2, '0')}/'
        '${local.year}';
  }

  void _toggleSearch() {
    setState(() {
      _isSearching = !_isSearching;
      _searchController.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;
    final notesStream = _notesStream;

    return Scaffold(
      backgroundColor: colors.surface,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: colors.surface,
        foregroundColor: colors.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 1,
        centerTitle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
        ),
        title: Text(
          isOromo ? 'Yaadannoo' : 'ማስታወሻዎች',
          style: TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 20,
            color: colors.onSurface,
          ),
        ),
        actions: [
          IconButton(
            tooltip: isOromo ? 'Barbaadi' : 'ፈልግ',
            icon: Icon(
              _isSearching ? Icons.close_rounded : Icons.search_rounded,
              color: colors.onSurface,
            ),
            onPressed: _toggleSearch,
          ),
          const SizedBox(width: 8),
        ],
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 3),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _openEditor(),
        backgroundColor: AppColors.primary,
        foregroundColor: colors.onPrimary,
        child: const Icon(Icons.add_rounded),
      ),
      body: SafeArea(
        child: Column(
          children: [
            if (_isSearching)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: TextField(
                  controller: _searchController,
                  autofocus: true,
                  onChanged: (_) => setState(() {}),
                  style: TextStyle(color: colors.onSurface),
                  decoration: InputDecoration(
                    hintText: isOromo
                        ? 'Yaadannoo barbaadi...'
                        : 'ማስታወሻ ፈልግ...',
                    prefixIcon: const Icon(Icons.search_rounded),
                    suffixIcon: _searchController.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: isOromo ? 'Haquu' : 'አጽዳ',
                            icon: const Icon(Icons.clear_rounded),
                            onPressed: () {
                              _searchController.clear();
                              setState(() {});
                            },
                          ),
                    filled: true,
                    fillColor: colors.surfaceContainerLow,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: colors.outlineVariant),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: colors.primary, width: 1.5),
                    ),
                  ),
                ),
              ),
            Expanded(
              child: StreamBuilder<List<Note>>(
                stream: notesStream,
                builder: (context, snapshot) {
                  if (snapshot.hasError) {
                    return Center(
                      child: Text(
                        isOromo
                            ? 'Yaadannoowwan fe\'uun hin danda\'amne.'
                            : 'ማስታወሻዎችን መክፈት አልተቻለም።',
                        style: TextStyle(color: colors.error),
                      ),
                    );
                  }

                  if (snapshot.connectionState == ConnectionState.waiting &&
                      !snapshot.hasData) {
                    return const Center(
                      child: CircularProgressIndicator(
                        color: AppColors.primary,
                      ),
                    );
                  }

                  final notes = snapshot.data ?? [];

                  if (notes.isEmpty) {
                    return Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 90,
                              height: 90,
                              decoration: BoxDecoration(
                                color: colors.primaryContainer,
                                shape: BoxShape.circle,
                              ),
                              child: Icon(
                                Icons.note_alt_outlined,
                                size: 45,
                                color: colors.primary,
                              ),
                            ),
                            const SizedBox(height: 20),
                            Text(
                              isOromo ? 'Yaadannoo hin qabdu' : 'ምንም ማስታወሻ የለም',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: colors.onSurface,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              isOromo
                                  ? 'Yaadannoo haaraa dabaluuf + tuqi.'
                                  : 'አዲስ ማስታወሻ ለመጨመር + ይጫኑ።',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 13,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }

                  final query = _searchController.text.trim().toLowerCase();

                  final filteredNotes = query.isEmpty
                      ? notes
                      : notes.where((note) {
                          return note.title.toLowerCase().contains(query) ||
                              note.content.toLowerCase().contains(query);
                        }).toList();

                  if (filteredNotes.isEmpty) {
                    return Center(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.search_off_rounded,
                              size: 55,
                              color: colors.onSurfaceVariant,
                            ),
                            const SizedBox(height: 16),
                            Text(
                              isOromo
                                  ? 'Yaadannoon barbaadde hin argamne.'
                                  : 'የፈለጉት ማስታወሻ አልተገኘም።',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 15,
                                color: colors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }

                  return ListView.separated(
                    padding: const EdgeInsets.all(20),
                    itemCount: filteredNotes.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 12),
                    itemBuilder: (context, index) {
                      final note = filteredNotes[index];

                      return Material(
                        color: colors.surfaceContainerLow,
                        borderRadius: BorderRadius.circular(16),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(16),
                          onTap: () => _openReader(note),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Row(
                              children: [
                                Container(
                                  width: 48,
                                  height: 48,
                                  decoration: BoxDecoration(
                                    color: colors.primaryContainer,
                                    shape: BoxShape.circle,
                                  ),
                                  child: Icon(
                                    Icons.description_outlined,
                                    color: colors.primary,
                                    size: 24,
                                  ),
                                ),
                                const SizedBox(width: 14),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        note.title,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.bold,
                                          color: colors.onSurface,
                                        ),
                                      ),
                                      const SizedBox(height: 6),
                                      Text(
                                        note.content.isEmpty
                                            ? (isOromo
                                                  ? 'Qabiyyee hin qabu'
                                                  : 'ይዘት የለውም')
                                            : note.content.replaceAll(
                                                '\n',
                                                ' ',
                                              ),
                                        maxLines: 2,
                                        overflow: TextOverflow.ellipsis,
                                        style: TextStyle(
                                          fontSize: 13,
                                          height: 1.4,
                                          color: colors.onSurfaceVariant,
                                        ),
                                      ),
                                      const SizedBox(height: 8),
                                      Text(
                                        '${isOromo ? 'Guyyaa haaromfame' : 'የተዘመነበት ቀን'}: ${_formatDate(note.updatedAt)}',
                                        style: TextStyle(
                                          fontSize: 11,
                                          color: colors.onSurfaceVariant,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                const SizedBox(width: 8),
                                Icon(
                                  Icons.chevron_right_rounded,
                                  color: colors.onSurfaceVariant,
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// --------------------------------------------------
// NOTE READER SCREEN
// --------------------------------------------------

class NoteReaderScreen extends ConsumerStatefulWidget {
  final Note initialNote;
  final Future<void> Function(Note note) onEdit;
  final Future<bool> Function(Note note) onDelete;

  const NoteReaderScreen({
    super.key,
    required this.initialNote,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  ConsumerState<NoteReaderScreen> createState() => _NoteReaderScreenState();
}

class _NoteReaderScreenState extends ConsumerState<NoteReaderScreen> {
  late int _selectedNoteId;

  late final Stream<List<Note>> _notesStream;

  @override
  void initState() {
    super.initState();

    _selectedNoteId = widget.initialNote.id;

    _notesStream = ref.read(appDatabaseProvider).watchAllNotes();
  }

  Future<void> _downloadNoteAsPdf(Note note) async {
    final language = ref.read(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    try {
      final regularFontData = await rootBundle.load(
        'lib/assets/fonts/NotoSansEthiopic-Regular.ttf',
      );

      final boldFontData = await rootBundle.load(
        'lib/assets/fonts/NotoSansEthiopic-Bold.ttf',
      );

      final regularFont = pw.Font.ttf(regularFontData);
      final boldFont = pw.Font.ttf(boldFontData);

      final pdfDocument = pw.Document();

      final date = note.updatedAt.toLocal();

      final formattedDate =
          '${date.day.toString().padLeft(2, '0')}/'
          '${date.month.toString().padLeft(2, '0')}/'
          '${date.year}';

      final fileName = note.title
          .replaceAll(RegExp(r'[<>:"/\\|?*]'), '_')
          .trim();

      pdfDocument.addPage(
        pw.MultiPage(
          pageFormat: PdfPageFormat.a4,
          theme: pw.ThemeData.withFont(base: regularFont, bold: boldFont),
          margin: const pw.EdgeInsets.all(40),
          build: (context) => [
            pw.Text(
              note.title,
              style: pw.TextStyle(font: boldFont, fontSize: 24),
            ),
            pw.SizedBox(height: 12),
            pw.Text(
              '${isOromo ? 'Guyyaa haaromfame' : 'የተዘመነበት ቀን'}: $formattedDate',
              style: pw.TextStyle(
                font: regularFont,
                fontSize: 10,
                color: PdfColors.grey700,
              ),
            ),
            pw.SizedBox(height: 24),
            pw.Divider(color: PdfColors.grey400),
            pw.SizedBox(height: 16),
            pw.Text(
              note.content,
              style: pw.TextStyle(
                font: regularFont,
                fontSize: 12,
                lineSpacing: 5,
              ),
            ),
          ],
        ),
      );

      final pdfBytes = await pdfDocument.save();

      final pdfFileName = '${fileName.isEmpty ? 'note' : fileName}.pdf';

      if (kIsWeb) {
        await Printing.layoutPdf(onLayout: (format) async => pdfBytes);
      } else {
        await Printing.sharePdf(bytes: pdfBytes, filename: pdfFileName);
      }
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'PDF qopheessuun hin danda\'amne: $error'
                : 'PDF ማዘጋጀት አልተቻለም: $error',
          ),
        ),
      );
    }
  }

  Future<void> _handleMenuAction(String action, Note selectedNote) async {
    final language = ref.read(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    switch (action) {
      case 'edit':
        await widget.onEdit(selectedNote);
        break;

      case 'delete':
        final deleted = await widget.onDelete(selectedNote);

        if (deleted && mounted) {
          Navigator.of(context).pop();
        }
        break;

      case 'copy':
        await Clipboard.setData(
          ClipboardData(
            text: '${selectedNote.title}\n\n${selectedNote.content}',
          ),
        );

        if (!mounted) return;

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              isOromo ? 'Yaadannoon garagalfameera.' : 'ማስታወሻው ተቀድቷል።',
            ),
          ),
        );
        break;

      case 'download_pdf':
        await _downloadNoteAsPdf(selectedNote);
        break;

      case 'share':
        await SharePlus.instance.share(
          ShareParams(
            text: '${selectedNote.title}\n\n${selectedNote.content}',
            subject: selectedNote.title,
          ),
        );
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;
    final notesStream = _notesStream;

    return StreamBuilder<List<Note>>(
      stream: notesStream,
      builder: (context, snapshot) {
        final notes = snapshot.data ?? [widget.initialNote];

        final selectedNote = notes.firstWhere(
          (note) => note.id == _selectedNoteId,
          orElse: () => widget.initialNote,
        );

        return Scaffold(
          backgroundColor: colors.surface,
          drawer: Drawer(
            backgroundColor: colors.surface,
            child: SafeArea(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.sticky_note_2_outlined,
                          color: AppColors.primary,
                          size: 26,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            isOromo ? 'Yaadannoowwan kee' : 'ማስታወሻዎችህ',
                            style: TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: colors.onSurface,
                            ),
                          ),
                        ),
                        IconButton(
                          tooltip: isOromo ? 'Cufi' : 'ዝጋ',
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.close),
                        ),
                      ],
                    ),
                  ),
                  Divider(height: 1, color: colors.outlineVariant),
                  Expanded(
                    child: notes.isEmpty
                        ? Center(
                            child: Text(
                              isOromo
                                  ? 'Yaadannoo hin jiru.'
                                  : 'ምንም ማስታወሻ የለም።',
                              style: TextStyle(color: colors.onSurfaceVariant),
                            ),
                          )
                        : ListView.separated(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            itemCount: notes.length,
                            separatorBuilder: (_, _) =>
                                const SizedBox(height: 4),
                            itemBuilder: (drawerContext, index) {
                              final note = notes[index];
                              final isSelected = note.id == _selectedNoteId;

                              return ListTile(
                                selected: isSelected,
                                selectedTileColor: colors.primaryContainer,
                                leading: Icon(
                                  isSelected
                                      ? Icons.description
                                      : Icons.description_outlined,
                                  color: colors.primary,
                                ),
                                title: Text(
                                  note.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontWeight: isSelected
                                        ? FontWeight.bold
                                        : FontWeight.normal,
                                    color: isSelected
                                        ? colors.onPrimaryContainer
                                        : colors.onSurface,
                                  ),
                                ),
                                trailing: isSelected
                                    ? Icon(
                                        Icons.check_circle,
                                        color: colors.primary,
                                        size: 19,
                                      )
                                    : null,
                                onTap: () {
                                  setState(() {
                                    _selectedNoteId = note.id;
                                  });

                                  Navigator.pop(drawerContext);
                                },
                              );
                            },
                          ),
                  ),
                ],
              ),
            ),
          ),
          appBar: AppBar(
            automaticallyImplyLeading: false,
            backgroundColor: colors.surface,
            foregroundColor: colors.onSurface,
            surfaceTintColor: Colors.transparent,
            elevation: 1,
            leading: IconButton(
              tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
              icon: const Icon(Icons.arrow_back_ios_new_rounded),
              onPressed: () => Navigator.of(context).pop(),
            ),
            title: Text(
              isOromo ? 'Yaadannoo' : 'ማስታወሻ',
              style: TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.bold,
                color: colors.onSurface,
              ),
            ),
            actions: [
              PopupMenuButton<String>(
                tooltip: isOromo ? 'Filannoowwan' : 'ተጨማሪ አማራጮች',
                icon: Icon(Icons.more_vert, color: colors.onSurface, size: 26),
                color: colors.surfaceContainerLow,
                surfaceTintColor: Colors.transparent,
                elevation: 8,
                onSelected: (value) {
                  unawaited(_handleMenuAction(value, selectedNote));
                },
                itemBuilder: (context) => [
                  PopupMenuItem(
                    value: 'edit',
                    child: Row(
                      children: [
                        const Icon(
                          Icons.edit_outlined,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'Gulaali' : 'አርትዕ',
                          style: TextStyle(color: colors.onSurface),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        Icon(Icons.delete_outline, color: colors.error),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'Haqi' : 'ሰርዝ',
                          style: TextStyle(color: colors.onSurface),
                        ),
                      ],
                    ),
                  ),
                  const PopupMenuDivider(),
                  PopupMenuItem(
                    value: 'copy',
                    child: Row(
                      children: [
                        const Icon(
                          Icons.copy_outlined,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'Garagalchi' : 'ቅዳ',
                          style: TextStyle(color: colors.onSurface),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'share',
                    child: Row(
                      children: [
                        const Icon(
                          Icons.share_outlined,
                          color: AppColors.primary,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'Qoodi' : 'አጋራ',
                          style: TextStyle(color: colors.onSurface),
                        ),
                      ],
                    ),
                  ),
                  const PopupMenuDivider(),
                  PopupMenuItem(
                    value: 'download_pdf',
                    child: Row(
                      children: [
                        Icon(
                          Icons.picture_as_pdf_outlined,
                          color: colors.error,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'PDF buusi' : 'PDF አውርድ',
                          style: TextStyle(color: colors.onSurface),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 8),
            ],
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Builder(
                    builder: (bodyContext) {
                      return InkWell(
                        borderRadius: BorderRadius.circular(10),
                        onTap: () {
                          Scaffold.of(bodyContext).openDrawer();
                        },
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            vertical: 8,
                            horizontal: 4,
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  selectedNote.title,
                                  style: TextStyle(
                                    fontSize: 25,
                                    fontWeight: FontWeight.bold,
                                    height: 1.4,
                                    color: colors.onSurface,
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              const Icon(
                                Icons.keyboard_arrow_down_rounded,
                                color: AppColors.primary,
                                size: 28,
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: 16),
                  Divider(color: colors.outlineVariant),
                  const SizedBox(height: 20),
                  SelectableText(
                    selectedNote.content.isEmpty
                        ? (isOromo
                              ? 'Yaadannoon kun qabiyyee hin qabu.'
                              : 'ይህ ማስታወሻ ይዘት የለውም።')
                        : selectedNote.content,
                    style: TextStyle(
                      fontSize: 16,
                      height: 1.8,
                      color: colors.onSurface,
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

// --------------------------------------------------
// NOTE EDITOR SCREEN
// --------------------------------------------------

class NoteEditorScreen extends ConsumerStatefulWidget {
  final Note? note;

  final Future<int> Function(String title, String content, int? noteId) onSave;

  const NoteEditorScreen({super.key, this.note, required this.onSave});

  @override
  ConsumerState<NoteEditorScreen> createState() => _NoteEditorScreenState();
}

class _NoteEditorScreenState extends ConsumerState<NoteEditorScreen>
    with WidgetsBindingObserver {
  late final TextEditingController _titleController;
  late final TextEditingController _contentController;

  final Duration _autoSaveDelay = const Duration(seconds: 1);

  Timer? _autoSaveTimer;
  Future<void> _saveQueue = Future<void>.value();

  int? _noteId;

  bool _isDirty = false;
  bool _isSaving = false;
  bool _allowPop = false;
  bool _isClosing = false;

  String _saveStatus = 'saved';

  bool get _isEditing => widget.note != null;

  String _statusText(bool isOromo) {
    switch (_saveStatus) {
      case 'not_saved':
        return isOromo ? 'Hin olkaa’amne' : 'አልተቀመጠም';
      case 'unsaved':
        return isOromo ? 'Jijjiiramni hin olkaa’amne jira' : 'ያልተቀመጡ ለውጦች';
      case 'add_title':
        return isOromo ? 'Olkaa’uuf mata-duree galchi' : 'ለማስቀመጥ ርዕስ ያስገቡ';
      case 'saving':
        return isOromo ? 'Olkaa’amaa jira...' : 'በመቀመጥ ላይ...';
      case 'failed':
        return isOromo ? 'Olkaa’uun hin milkoofne' : 'ማስቀመጥ አልተሳካም';
      default:
        return isOromo ? 'Olkaa’ameera' : 'ተቀምጧል';
    }
  }

  @override
  void initState() {
    super.initState();

    WidgetsBinding.instance.addObserver(this);

    _noteId = widget.note?.id;

    _titleController = TextEditingController(text: widget.note?.title ?? '');

    _contentController = TextEditingController(
      text: widget.note?.content ?? '',
    );

    if (widget.note == null) {
      _saveStatus = 'not_saved';
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive) {
      unawaited(_saveNote());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _autoSaveTimer?.cancel();

    _titleController.dispose();
    _contentController.dispose();

    super.dispose();
  }

  void _onTextChanged() {
    _isDirty = true;

    setState(() {
      _saveStatus = 'unsaved';
    });

    _autoSaveTimer?.cancel();

    _autoSaveTimer = Timer(_autoSaveDelay, () {
      unawaited(_saveNote());
    });
  }

  Future<bool> _performSave() async {
    final title = _titleController.text.trim();
    final content = _contentController.text.trim();

    if (title.isEmpty) {
      if (_noteId == null && content.isEmpty) {
        return true;
      }

      setState(() {
        _saveStatus = 'add_title';
      });

      return false;
    }

    if (!_isDirty && _noteId != null) {
      return true;
    }

    setState(() {
      _isSaving = true;
      _saveStatus = 'saving';
    });

    try {
      final savedId = await widget.onSave(title, content, _noteId);

      if (!mounted) return false;

      _noteId = savedId;

      final unchanged =
          title == _titleController.text.trim() &&
          content == _contentController.text.trim();

      if (unchanged) {
        _isDirty = false;

        setState(() {
          _saveStatus = 'saved';
        });
      } else {
        _isDirty = true;

        setState(() {
          _saveStatus = 'unsaved';
        });
      }

      return true;
    } catch (error) {
      if (!mounted) return false;

      setState(() {
        _saveStatus = 'failed';
      });

      final isOromo = ref.read(languageProvider) == AppLanguage.oromo;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            isOromo
                ? 'Yaadannoo olkaa’uun hin danda’amne: $error'
                : 'ማስታወሻውን ማስቀመጥ አልተቻለም: $error',
          ),
        ),
      );

      return false;
    } finally {
      if (mounted) {
        setState(() {
          _isSaving = false;
        });
      }
    }
  }

  Future<bool> _saveNote() async {
    _autoSaveTimer?.cancel();

    final completer = Completer<bool>();

    _saveQueue = _saveQueue.then((_) async {
      if (!mounted) {
        completer.complete(false);
        return;
      }

      final result = await _performSave();
      completer.complete(result);
    });

    return completer.future;
  }

  Future<void> _closeEditor() async {
    if (_isClosing) return;

    _isClosing = true;

    final saved = await _saveNote();

    if (!mounted) return;

    if (!saved) {
      _isClosing = false;
      return;
    }

    setState(() {
      _allowPop = true;
    });

    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final colors = Theme.of(context).colorScheme;

    final titleHint = isOromo ? 'Mata-duree yaadannoo' : 'የማስታወሻ ርዕስ';
    final contentHint = isOromo
        ? 'Yaadannoo kee asitti barreessi...'
        : 'ማስታወሻዎን እዚህ ይጻፉ...';

    return PopScope(
      canPop: _allowPop,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) {
          _closeEditor();
        }
      },
      child: Scaffold(
        backgroundColor: colors.surface,
        resizeToAvoidBottomInset: true,
        appBar: AppBar(
          backgroundColor: colors.surface,
          foregroundColor: colors.onSurface,
          surfaceTintColor: Colors.transparent,
          elevation: 1,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded),
            onPressed: _closeEditor,
          ),
          title: Text(
            _isEditing
                ? (isOromo ? 'Yaadannoo gulaali' : 'ማስታወሻ አርትዕ')
                : (isOromo ? 'Yaadannoo haaraa' : 'አዲስ ማስታወሻ'),
            style: TextStyle(
              color: colors.onSurface,
              fontWeight: FontWeight.bold,
              fontSize: 18,
            ),
          ),
          actions: [
            Center(
              child: Padding(
                padding: const EdgeInsets.only(right: 8),
                child: Text(
                  _statusText(isOromo),
                  style: TextStyle(
                    color: _saveStatus == 'failed'
                        ? colors.error
                        : colors.onSurfaceVariant,
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ),
            TextButton(
              onPressed: _isSaving ? null : _closeEditor,
              child: Text(
                isOromo ? 'Olkaa’i' : 'አስቀምጥ',
                style: const TextStyle(
                  color: AppColors.primary,
                  fontWeight: FontWeight.bold,
                  fontSize: 16,
                ),
              ),
            ),
            const SizedBox(width: 8),
          ],
        ),
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                TextField(
                  controller: _titleController,
                  onChanged: (_) => _onTextChanged(),
                  maxLength: 120,
                  style: TextStyle(
                    color: colors.onSurface,
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                  cursorColor: colors.primary,
                  decoration: InputDecoration(
                    hintText: titleHint,
                    hintStyle: TextStyle(
                      color: colors.onSurfaceVariant,
                      fontSize: 22,
                    ),
                    filled: true,
                    fillColor: colors.surfaceContainerLow,
                    counterStyle: TextStyle(color: colors.onSurfaceVariant),
                    contentPadding: const EdgeInsets.all(16),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: colors.outlineVariant),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide(color: colors.primary, width: 1.5),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                Expanded(
                  child: TextField(
                    controller: _contentController,
                    onChanged: (_) => _onTextChanged(),
                    expands: true,
                    minLines: null,
                    maxLines: null,
                    textAlignVertical: TextAlignVertical.top,
                    keyboardType: TextInputType.multiline,
                    style: TextStyle(
                      color: colors.onSurface,
                      fontSize: 16,
                      height: 1.6,
                    ),
                    cursorColor: colors.primary,
                    decoration: InputDecoration(
                      hintText: contentHint,
                      hintStyle: TextStyle(
                        color: colors.onSurfaceVariant,
                        fontSize: 16,
                      ),
                      filled: true,
                      fillColor: colors.surfaceContainerLow,
                      contentPadding: const EdgeInsets.all(18),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide.none,
                      ),
                      enabledBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(color: colors.outlineVariant),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide(
                          color: colors.primary,
                          width: 1.5,
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
