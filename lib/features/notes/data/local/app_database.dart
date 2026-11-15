import 'package:drift/drift.dart';

import 'notes_table.dart';

part 'app_database.g.dart';

@DriftDatabase(tables: [Notes])
class AppDatabase extends _$AppDatabase {
  AppDatabase(super.executor);

  @override
  int get schemaVersion => 1;

  // Watch all notes, newest first.
  Stream<List<Note>> watchAllNotes() {
    return (select(notes)..orderBy([
          (note) =>
              OrderingTerm(expression: note.updatedAt, mode: OrderingMode.desc),
        ]))
        .watch();
  }

  // Create a new note.
  Future<int> insertNote({required String title, required String content}) {
    return into(notes)
        .insert(NotesCompanion.insert(title: title, content: content));
  }

  // Update an existing note.
  Future<int> updateNote({
    required int id,
    required String title,
    required String content,
  }) {
    return (update(notes)..where((note) => note.id.equals(id))).write(
      NotesCompanion(
        title: Value(title),
        content: Value(content),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  // Delete a note.
  Future<int> deleteNote(int id) {
    return (delete(notes)..where((note) => note.id.equals(id))).go();
  }
}
