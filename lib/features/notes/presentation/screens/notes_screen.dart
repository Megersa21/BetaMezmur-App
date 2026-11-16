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
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Delete Note?'),
        content: const Text('Are you sure you want to delete this note?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text(
              'Delete',
              style: TextStyle(color: AppColors.error),
            ),
          ),
        ],
      ),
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

  @override
  Widget build(BuildContext context) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;
    final notesStream = ref.watch(appDatabaseProvider).watchAllNotes();

    return Scaffold(
      backgroundColor: AppColors.lightBackground,
      appBar: AppBar(
        automaticallyImplyLeading: false,
        backgroundColor: Colors.white,
        foregroundColor: AppColors.lightText,
        surfaceTintColor: Colors.transparent,
        elevation: 2,
        centerTitle: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(24)),
        ),
        title: Text(
          isOromo ? 'Yaadannoo' : 'ማስታወሻዎች',
          style: const TextStyle(
            fontWeight: FontWeight.bold,
            fontSize: 20,
            color: AppColors.lightText,
          ),
        ),
        actions: [
          PopupMenuButton<String>(
            icon: const Icon(Icons.more_vert),
            color: Colors.white,
            surfaceTintColor: Colors.transparent,
            onSelected: (value) {
              if (value == 'profile') {
                Navigator.pushNamed(context, '/profile');
              }
            },
            itemBuilder: (context) => [
              PopupMenuItem(
                value: 'profile',
                child: Row(
                  children: [
                    const Icon(
                      Icons.person_outline,
                      color: AppColors.lightText,
                    ),
                    const SizedBox(width: 10),
                    Text(
                      isOromo ? 'Piroofaayilii' : 'መገለጫ',
                      style: const TextStyle(color: AppColors.lightText),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
      bottomNavigationBar: const AppBottomNavBar(currentIndex: 3),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _openEditor(),
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        child: const Icon(Icons.add_rounded),
      ),
      body: SafeArea(
        child: StreamBuilder<List<Note>>(
          stream: notesStream,
          builder: (context, snapshot) {
            if (snapshot.hasError) {
              return const Center(
                child: Text(
                  'Unable to load notes.',
                  style: TextStyle(color: AppColors.error),
                ),
              );
            }

            if (snapshot.connectionState == ConnectionState.waiting &&
                !snapshot.hasData) {
              return const Center(
                child: CircularProgressIndicator(color: AppColors.primary),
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
                        decoration: const BoxDecoration(
                          color: AppColors.primaryLight,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(
                          Icons.note_alt_outlined,
                          size: 45,
                          color: AppColors.primary,
                        ),
                      ),
                      const SizedBox(height: 20),
                      Text(
                        isOromo ? 'Yaadannoo hin qabdu' : 'ምንም ማስታወሻ የለም',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                          color: AppColors.lightText,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        isOromo
                            ? 'Yaadannoo haaraa dabaluuf + tuqi.'
                            : 'አዲስ ማስታወሻ ለመጨመር + ይጫኑ።',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.lightSecondaryText,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }

            return ListView.separated(
              padding: const EdgeInsets.all(20),
              itemCount: notes.length,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (context, index) {
                final note = notes[index];

                return Material(
                  color: Colors.white,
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
                            decoration: const BoxDecoration(
                              color: AppColors.primaryLight,
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.description_outlined,
                              color: AppColors.primary,
                              size: 24,
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  note.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                    color: AppColors.lightText,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  note.content.isEmpty
                                      ? 'No content'
                                      : note.content.replaceAll('\n', ' '),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 13,
                                    height: 1.4,
                                    color: AppColors.lightSecondaryText,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  'Updated ${_formatDate(note.updatedAt)}',
                                  style: const TextStyle(
                                    fontSize: 11,
                                    color: AppColors.lightSecondaryText,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Icon(
                            Icons.chevron_right_rounded,
                            color: AppColors.lightSecondaryText,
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

  @override
  void initState() {
    super.initState();
    _selectedNoteId = widget.initialNote.id;
  }

  Future<void> _downloadNoteAsPdf(Note note) async {
    try {
      // Load fonts that support Amharic and other Ethiopic characters.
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

      final language = ref.read(languageProvider);
      final isOromo = language == AppLanguage.oromo;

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
              '${isOromo ? 'Guyyaa haaromfame' : 'የተዘመነበት ቀን'}: '
              '$formattedDate',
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

      // Generate the PDF only once.
      final pdfBytes = await pdfDocument.save();

      final pdfFileName = '${fileName.isEmpty ? 'note' : fileName}.pdf';

      if (kIsWeb) {
        // Chrome: open the browser print dialog.
        // The user can choose "Save as PDF".
        await Printing.layoutPdf(onLayout: (format) async => pdfBytes);
      } else {
        // Android and other supported native platforms: share the PDF.
        await Printing.sharePdf(bytes: pdfBytes, filename: pdfFileName);
      }
    } catch (error) {
      if (!mounted) return;

      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text('Could not create PDF: $error')));
    }
  }

  Future<void> _handleMenuAction(String action, Note selectedNote) async {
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
          const SnackBar(content: Text('Note copied to clipboard.')),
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
    final notesStream = ref.watch(appDatabaseProvider).watchAllNotes();

    return StreamBuilder<List<Note>>(
      stream: notesStream,
      builder: (context, snapshot) {
        final notes = snapshot.data ?? [widget.initialNote];

        final selectedNote = notes.firstWhere(
          (note) => note.id == _selectedNoteId,
          orElse: () => widget.initialNote,
        );

        return Scaffold(
          backgroundColor: AppColors.lightBackground,

          drawer: Drawer(
            backgroundColor: Colors.white,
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
                            style: const TextStyle(
                              fontSize: 20,
                              fontWeight: FontWeight.bold,
                              color: AppColors.lightText,
                            ),
                          ),
                        ),
                        IconButton(
                          tooltip: 'Close',
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.close),
                        ),
                      ],
                    ),
                  ),
                  const Divider(height: 1),
                  Expanded(
                    child: notes.isEmpty
                        ? const Center(child: Text('No notes available.'))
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
                                selectedTileColor: AppColors.primaryLight,
                                leading: Icon(
                                  isSelected
                                      ? Icons.description
                                      : Icons.description_outlined,
                                  color: AppColors.primary,
                                ),
                                title: Text(
                                  note.title,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    fontWeight: isSelected
                                        ? FontWeight.bold
                                        : FontWeight.normal,
                                    color: AppColors.lightText,
                                  ),
                                ),
                                trailing: isSelected
                                    ? const Icon(
                                        Icons.check_circle,
                                        color: AppColors.primary,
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
            backgroundColor: Colors.white,
            foregroundColor: AppColors.lightText,
            surfaceTintColor: Colors.transparent,
            elevation: 1,
            leading: IconButton(
              tooltip: isOromo ? 'Deebi’i' : 'ተመለስ',
              icon: const Icon(
                Icons.arrow_back_ios_new_rounded,
                color: AppColors.lightText,
              ),
              onPressed: () => Navigator.of(context).pop(),
            ),
            title: Text(
              isOromo ? 'Yaadannoo' : 'ማስታወሻዎች',
              style: const TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.bold,
                color: AppColors.lightText,
              ),
            ),
            actions: [
              PopupMenuButton<String>(
                tooltip: isOromo ? 'Filannoowwan' : 'ተጨማሪ አማራጮች',
                icon: const Icon(
                  Icons.more_vert,
                  color: AppColors.lightText,
                  size: 26,
                ),
                color: Colors.white,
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
                          style: const TextStyle(color: AppColors.lightText),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'delete',
                    child: Row(
                      children: [
                        const Icon(
                          Icons.delete_outline,
                          color: AppColors.error,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'Haqi' : 'ሰርዝ',
                          style: const TextStyle(color: AppColors.lightText),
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
                          style: const TextStyle(color: AppColors.lightText),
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
                          style: const TextStyle(color: AppColors.lightText),
                        ),
                      ],
                    ),
                  ),
                  const PopupMenuDivider(),
                  PopupMenuItem(
                    value: 'download_pdf',
                    child: Row(
                      children: [
                        const Icon(
                          Icons.picture_as_pdf_outlined,
                          color: AppColors.error,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          isOromo ? 'PDF buusi' : 'PDF አውርድ',
                          style: const TextStyle(color: AppColors.lightText),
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
                                  style: const TextStyle(
                                    fontSize: 25,
                                    fontWeight: FontWeight.bold,
                                    height: 1.4,
                                    color: AppColors.lightText,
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
                  const Divider(color: AppColors.primaryLight),
                  const SizedBox(height: 20),
                  SelectableText(
                    selectedNote.content.isEmpty
                        ? 'This note has no content.'
                        : selectedNote.content,
                    style: const TextStyle(
                      fontSize: 16,
                      height: 1.8,
                      color: AppColors.lightText,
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

class NoteEditorScreen extends StatefulWidget {
  final Note? note;

  final Future<int> Function(String title, String content, int? noteId) onSave;

  const NoteEditorScreen({super.key, this.note, required this.onSave});

  @override
  State<NoteEditorScreen> createState() => _NoteEditorScreenState();
}

class _NoteEditorScreenState extends State<NoteEditorScreen>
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

  String _saveStatus = 'Saved';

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
      _saveStatus = 'Not saved';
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
      _saveStatus = 'Unsaved changes';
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
        _saveStatus = 'Add a title to save';
      });

      return false;
    }

    if (!_isDirty && _noteId != null) {
      return true;
    }

    setState(() {
      _isSaving = true;
      _saveStatus = 'Saving...';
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
          _saveStatus = 'Saved';
        });
      } else {
        _isDirty = true;

        setState(() {
          _saveStatus = 'Unsaved changes';
        });
      }

      return true;
    } catch (error) {
      if (!mounted) return false;

      setState(() {
        _saveStatus = 'Save failed';
      });

      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Could not save note: $error')));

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
    final isEditing = widget.note != null;

    return PopScope(
      canPop: _allowPop,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) {
          _closeEditor();
        }
      },
      child: Scaffold(
        backgroundColor: AppColors.lightBackground,
        resizeToAvoidBottomInset: true,
        appBar: AppBar(
          backgroundColor: Colors.white,
          foregroundColor: AppColors.lightText,
          surfaceTintColor: Colors.transparent,
          elevation: 1,
          leading: IconButton(
            icon: const Icon(Icons.arrow_back_ios_new_rounded),
            onPressed: _closeEditor,
          ),
          title: Text(
            isEditing ? 'Edit Note' : 'New Note',
            style: const TextStyle(
              color: AppColors.lightText,
              fontWeight: FontWeight.bold,
              fontSize: 18,
            ),
          ),
          actions: [
            Center(
              child: Padding(
                padding: const EdgeInsets.only(right: 8),
                child: Text(
                  _saveStatus,
                  style: TextStyle(
                    color: _saveStatus == 'Save failed'
                        ? AppColors.error
                        : AppColors.lightSecondaryText,
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
            ),
            TextButton(
              onPressed: _isSaving ? null : _closeEditor,
              child: const Text(
                'Save',
                style: TextStyle(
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
                  style: const TextStyle(
                    color: AppColors.lightText,
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                  cursorColor: AppColors.primary,
                  decoration: InputDecoration(
                    hintText: 'Note title',
                    hintStyle: const TextStyle(
                      color: AppColors.lightSecondaryText,
                      fontSize: 22,
                    ),
                    filled: true,
                    fillColor: Colors.white,
                    counterStyle: const TextStyle(
                      color: AppColors.lightSecondaryText,
                    ),
                    contentPadding: const EdgeInsets.all(16),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(14),
                      borderSide: BorderSide.none,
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
                    style: const TextStyle(
                      color: AppColors.lightText,
                      fontSize: 16,
                      height: 1.6,
                    ),
                    cursorColor: AppColors.primary,
                    decoration: InputDecoration(
                      hintText: 'Write your note here...',
                      hintStyle: const TextStyle(
                        color: AppColors.lightSecondaryText,
                        fontSize: 16,
                      ),
                      filled: true,
                      fillColor: Colors.white,
                      contentPadding: const EdgeInsets.all(18),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide.none,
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
