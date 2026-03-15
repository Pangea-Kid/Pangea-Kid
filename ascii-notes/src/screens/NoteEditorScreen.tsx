import React, { useState, useLayoutEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  Platform, Alert, KeyboardAvoidingView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { upsertNote, deleteNote } from '../utils/storage';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922',
  greenDark: '#003311', border: '#00FF41', amber: '#FFB000', red: '#FF3333',
};

type Nav   = NativeStackNavigationProp<RootStackParams, 'NoteEditor'>;
type Route = RouteProp<RootStackParams, 'NoteEditor'>;

export default function NoteEditorScreen() {
  const nav   = useNavigation<Nav>();
  const route = useRoute<Route>();

  const { id = Date.now().toString(), title: initTitle = '', body: initBody = '' } = route.params ?? {};

  const [title, setTitle] = useState(initTitle);
  const [body,  setBody]  = useState(initBody);
  const [saved, setSaved] = useState(true);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const charCount = body.length;

  const doSave = async () => {
    await upsertNote({ id, title: title || '(untitled)', body, updatedAt: Date.now() });
    setSaved(true);
  };

  const doDelete = () => {
    Alert.alert('DELETE', 'Delete this note?', [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'DELETE', style: 'destructive', onPress: () => deleteNote(id).then(() => nav.goBack()) },
    ]);
  };

  useLayoutEffect(() => {
    nav.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity onPress={doSave}>
            <Text style={{ color: saved ? C.greenDim : C.amber, fontFamily: MONO, fontSize: 13 }}>
              {saved ? '[saved]' : '[SAVE]'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={doDelete}>
            <Text style={{ color: C.red, fontFamily: MONO, fontSize: 13 }}>[DEL]</Text>
          </TouchableOpacity>
        </View>
      ),
    });
  }, [saved, doSave, doDelete]);

  const onTitleChange = (t: string) => { setTitle(t); setSaved(false); };
  const onBodyChange  = (b: string) => { setBody(b);  setSaved(false); };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={s.container}>
          {/* Title */}
          <TextInput
            style={s.titleInput}
            value={title}
            onChangeText={onTitleChange}
            placeholder=">> title..."
            placeholderTextColor={C.greenDim}
            cursorColor={C.green}
            selectionColor={C.greenDark}
          />
          <Text style={s.divider}>{'═'.repeat(42)}</Text>

          {/* Body */}
          <TextInput
            style={s.bodyInput}
            value={body}
            onChangeText={onBodyChange}
            placeholder={'> start typing...\n_'}
            placeholderTextColor={C.greenDim}
            multiline
            textAlignVertical="top"
            cursorColor={C.green}
            selectionColor={C.greenDark}
          />

          {/* Footer stats */}
          <Text style={s.divider}>{'─'.repeat(42)}</Text>
          <View style={s.footer}>
            <Text style={s.stat}>WORDS: {wordCount}</Text>
            <Text style={s.stat}>CHARS: {charCount}</Text>
            <Text style={s.stat}>LINES: {body.split('\n').length}</Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  kav:  { flex: 1 },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  titleInput: {
    color: C.amber,
    fontFamily: MONO,
    fontSize: 18,
    paddingVertical: 10,
    borderBottomWidth: 0,
  },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  bodyInput: {
    flex: 1,
    color: C.green,
    fontFamily: MONO,
    fontSize: 14,
    lineHeight: 22,
    paddingTop: 12,
  },
  footer: { flexDirection: 'row', gap: 20, paddingVertical: 8 },
  stat: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
});
