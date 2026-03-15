import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, TextInput, Alert, Platform,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { loadNotes, deleteNote, Note } from '../utils/storage';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922',
  greenDark: '#003311', border: '#00FF41', amber: '#FFB000',
  red: '#FF3333', gray: '#333333',
};

type Nav = NativeStackNavigationProp<RootStackParams, 'NoteList'>;

function fmtDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${(d.getMonth()+1).toString().padStart(2,'0')}-${d.getDate().toString().padStart(2,'0')} ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

export default function NoteListScreen() {
  const nav = useNavigation<Nav>();
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');

  useFocusEffect(useCallback(() => {
    loadNotes().then(setNotes);
  }, []));

  const filtered = search
    ? notes.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || n.body.toLowerCase().includes(search.toLowerCase()))
    : notes;

  const handleDelete = (id: string, title: string) => {
    Alert.alert('DELETE NOTE', `Delete "${title}"?`, [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'DELETE', style: 'destructive', onPress: () => deleteNote(id).then(setNotes) },
    ]);
  };

  const newNote = () => nav.navigate('NoteEditor', { id: Date.now().toString() });

  const renderItem = ({ item }: { item: Note }) => (
    <TouchableOpacity
      style={s.noteRow}
      onPress={() => nav.navigate('NoteEditor', { id: item.id, title: item.title, body: item.body })}
      onLongPress={() => handleDelete(item.id, item.title)}
    >
      <View style={s.noteTop}>
        <Text style={s.noteTitle} numberOfLines={1}>{item.title || '(untitled)'}</Text>
        <Text style={s.noteDate}>{fmtDate(item.updatedAt)}</Text>
      </View>
      <Text style={s.notePreview} numberOfLines={2}>{item.body}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Search bar */}
        <View style={s.searchRow}>
          <Text style={s.searchIcon}>SEARCH: </Text>
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="type to filter..."
            placeholderTextColor={C.greenDim}
            cursorColor={C.green}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={s.clearBtn}>[X]</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={s.divider}>{'─'.repeat(42)}</Text>

        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>{'> no notes found_'}</Text>
            <Text style={s.emptyHint}>{'  press [+] to create one'}</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            style={s.list}
            ItemSeparatorComponent={() => <Text style={s.sep}>{'─'.repeat(42)}</Text>}
          />
        )}

        <Text style={s.divider}>{'─'.repeat(42)}</Text>
        <TouchableOpacity style={s.addBtn} onPress={newNote}>
          <Text style={s.addBtnText}>[+] NEW NOTE</Text>
        </TouchableOpacity>
        <Text style={s.hint}>long-press a note to delete</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  searchIcon: { color: C.greenDim, fontFamily: MONO, fontSize: 13 },
  searchInput: { flex: 1, color: C.green, fontFamily: MONO, fontSize: 13, padding: 0 },
  clearBtn: { color: C.red, fontFamily: MONO, fontSize: 13, paddingHorizontal: 8 },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  list: { flex: 1 },
  noteRow: { paddingVertical: 12 },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 4 },
  noteTitle: { color: C.green, fontFamily: MONO, fontSize: 15, flex: 1 },
  noteDate:  { color: C.greenDim, fontFamily: MONO, fontSize: 10, marginLeft: 8 },
  notePreview: { color: C.gray, fontFamily: MONO, fontSize: 12 },
  sep: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  emptyHint: { color: C.gray, fontFamily: MONO, fontSize: 13, marginTop: 8 },
  addBtn: { paddingVertical: 14, alignItems: 'center' },
  addBtnText: { color: C.amber, fontFamily: MONO, fontSize: 17 },
  hint: { color: C.gray, fontFamily: MONO, fontSize: 10, textAlign: 'center', paddingBottom: 8 },
});
