import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Platform, Keyboard, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922',
  greenDark: '#003311', amber: '#FFB000', red: '#FF3333', gray: '#444444',
};

type Priority = 'LOW' | 'MED' | 'HI';
type Filter   = 'ALL' | 'OPEN' | 'DONE';

interface Task {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  createdAt: number;
}

const STORAGE_KEY = 'ascii_tasks_v1';

const PRI_COLOR: Record<Priority, string> = {
  LOW: C.greenDim,
  MED: C.amber,
  HI:  C.red,
};
const PRI_CYCLE: Priority[] = ['LOW', 'MED', 'HI'];

export default function TaskListScreen() {
  const [tasks, setTasks]   = useState<Task[]>([]);
  const [input, setInput]   = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [pri, setPri]       = useState<Priority>('MED');
  const inputRef            = useRef<TextInput>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) setTasks(JSON.parse(raw));
    });
  }, []);

  const persist = (updated: Task[]) => {
    setTasks(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const addTask = () => {
    const text = input.trim();
    if (!text) return;
    const task: Task = { id: Date.now().toString(), text, done: false, priority: pri, createdAt: Date.now() };
    persist([task, ...tasks]);
    setInput('');
    Keyboard.dismiss();
  };

  const toggle = (id: string) => persist(tasks.map(t => t.id === id ? { ...t, done: !t.done } : t));

  const remove = (id: string) => {
    Alert.alert('DELETE', 'Remove this task?', [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'DELETE', onPress: () => persist(tasks.filter(t => t.id !== id)) },
    ]);
  };

  const clearDone = () => {
    Alert.alert('CLEAR DONE', 'Remove all completed tasks?', [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'CLEAR', onPress: () => persist(tasks.filter(t => !t.done)) },
    ]);
  };

  const cyclePri = () => {
    const idx = PRI_CYCLE.indexOf(pri);
    setPri(PRI_CYCLE[(idx + 1) % PRI_CYCLE.length]);
  };

  const filtered = tasks.filter(t => {
    if (filter === 'OPEN') return !t.done;
    if (filter === 'DONE') return t.done;
    return true;
  }).sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const order: Priority[] = ['HI', 'MED', 'LOW'];
    return order.indexOf(a.priority) - order.indexOf(b.priority);
  });

  const openCount = tasks.filter(t => !t.done).length;
  const doneCount = tasks.filter(t => t.done).length;

  const renderTask = ({ item }: { item: Task }) => (
    <View style={s.taskRow}>
      <TouchableOpacity onPress={() => toggle(item.id)} style={s.checkbox}>
        <Text style={[s.checkboxText, { color: item.done ? C.greenDim : C.green }]}>
          {item.done ? '[X]' : '[ ]'}
        </Text>
      </TouchableOpacity>
      <Text style={[s.priTag, { color: PRI_COLOR[item.priority] }]}>{item.priority}</Text>
      <Text style={[s.taskText, item.done && s.taskDone]} numberOfLines={2}>{item.text}</Text>
      <TouchableOpacity onPress={() => remove(item.id)} style={s.delBtn}>
        <Text style={s.delText}>[X]</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Header */}
        <Text style={s.header}>╔══════════════════════════╗</Text>
        <Text style={s.header}>║      ASCII  TASKS         ║</Text>
        <Text style={s.header}>╠══════════════════════════╣</Text>

        {/* Stats */}
        <View style={s.statsRow}>
          <Text style={s.stat}>OPEN: {openCount}</Text>
          <Text style={s.stat}>DONE: {doneCount}</Text>
          <Text style={s.stat}>TOTAL: {tasks.length}</Text>
          {doneCount > 0 && (
            <TouchableOpacity onPress={clearDone}>
              <Text style={s.clearBtn}>[CLEAR DONE]</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter bar */}
        <View style={s.filterRow}>
          {(['ALL', 'OPEN', 'DONE'] as Filter[]).map(f => (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={s.filterBtn}>
              <Text style={[s.filterText, filter === f && s.filterActive]}>{filter === f ? `[${f}]` : ` ${f} `}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.divider}>{'─'.repeat(42)}</Text>

        {/* Task list */}
        {filtered.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>{'> no tasks here_'}</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={item => item.id}
            renderItem={renderTask}
            style={s.list}
            ItemSeparatorComponent={() => <Text style={s.sep}>{'·'.repeat(42)}</Text>}
          />
        )}

        {/* Input row */}
        <Text style={s.divider}>{'─'.repeat(42)}</Text>
        <View style={s.inputRow}>
          <TouchableOpacity onPress={cyclePri} style={s.priBtn}>
            <Text style={[s.priLabel, { color: PRI_COLOR[pri] }]}>[{pri}]</Text>
          </TouchableOpacity>
          <TextInput
            ref={inputRef}
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="new task..."
            placeholderTextColor={C.greenDim}
            cursorColor={C.green}
            onSubmitEditing={addTask}
            returnKeyType="done"
          />
          <TouchableOpacity onPress={addTask} style={s.addBtn}>
            <Text style={s.addText}>[+]</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.hint}>tap priority to cycle · long-press to delete</Text>
        <Text style={s.footer}>╚══════════════════════════╝</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  header: { color: C.green, fontFamily: MONO, fontSize: 13, alignSelf: 'center' },
  statsRow: { flexDirection: 'row', gap: 12, paddingVertical: 6, alignItems: 'center' },
  stat: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  clearBtn: { color: C.red, fontFamily: MONO, fontSize: 11, marginLeft: 'auto' },
  filterRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  filterBtn: { paddingHorizontal: 4 },
  filterText: { color: C.greenDim, fontFamily: MONO, fontSize: 13 },
  filterActive: { color: C.green },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  list: { flex: 1 },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 10, gap: 8 },
  checkbox: { paddingTop: 1 },
  checkboxText: { fontFamily: MONO, fontSize: 15 },
  priTag: { fontFamily: MONO, fontSize: 10, paddingTop: 3, width: 28 },
  taskText: { flex: 1, color: C.green, fontFamily: MONO, fontSize: 14 },
  taskDone: { color: C.gray, textDecorationLine: 'line-through' },
  delBtn: { paddingLeft: 4 },
  delText: { color: C.red, fontFamily: MONO, fontSize: 13 },
  sep: { color: C.greenDark, fontFamily: MONO, fontSize: 9 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  priBtn: { paddingHorizontal: 4 },
  priLabel: { fontFamily: MONO, fontSize: 13 },
  input: { flex: 1, color: C.green, fontFamily: MONO, fontSize: 14, padding: 0 },
  addBtn: { paddingHorizontal: 4 },
  addText: { color: C.amber, fontFamily: MONO, fontSize: 18 },
  hint: { color: C.gray, fontFamily: MONO, fontSize: 9, paddingBottom: 4 },
  footer: { color: C.green, fontFamily: MONO, fontSize: 13, alignSelf: 'center', paddingBottom: 4 },
});
