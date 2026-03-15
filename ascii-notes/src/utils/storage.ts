import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Note {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

const KEY = 'ascii_notes_v1';

export async function loadNotes(): Promise<Note[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  return JSON.parse(raw) as Note[];
}

export async function saveNotes(notes: Note[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(notes));
}

export async function upsertNote(note: Note): Promise<Note[]> {
  const notes = await loadNotes();
  const idx = notes.findIndex(n => n.id === note.id);
  if (idx >= 0) notes[idx] = note;
  else notes.unshift(note);
  notes.sort((a, b) => b.updatedAt - a.updatedAt);
  await saveNotes(notes);
  return notes;
}

export async function deleteNote(id: string): Promise<Note[]> {
  const notes = await loadNotes();
  const filtered = notes.filter(n => n.id !== id);
  await saveNotes(filtered);
  return filtered;
}
