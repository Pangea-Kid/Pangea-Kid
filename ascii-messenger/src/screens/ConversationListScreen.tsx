import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Alert, TextInput, Modal, Platform,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { loadConversations, addConversation, deleteConversation, Conversation } from '../utils/storage';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  amber: '#FFB000', red: '#FF3333', gray: '#444444',
};

type Nav = NativeStackNavigationProp<RootStackParams, 'ConversationList'>;

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000)   return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export default function ConversationListScreen() {
  const nav = useNavigation<Nav>();
  const [convs, setConvs]       = useState<Conversation[]>([]);
  const [showNew, setShowNew]   = useState(false);
  const [newName, setNewName]   = useState('');

  useFocusEffect(useCallback(() => {
    loadConversations().then(setConvs);
  }, []));

  const openChat = (conv: Conversation) => {
    nav.navigate('Chat', { conversationId: conv.id, name: conv.name });
  };

  const longPress = (conv: Conversation) => {
    Alert.alert(conv.name, undefined, [
      { text: 'DELETE', style: 'destructive', onPress: () => deleteConversation(conv.id).then(setConvs) },
      { text: 'CANCEL', style: 'cancel' },
    ]);
  };

  const createConv = async () => {
    if (!newName.trim()) return;
    const initials = newName.trim().split(' ').map(w => w[0]?.toUpperCase() ?? '').join('').slice(0, 2);
    const conv: Conversation = {
      id: Date.now().toString(),
      name: newName.trim(),
      avatar: initials || '??',
      messages: [],
      lastActivity: Date.now(),
    };
    const updated = await addConversation(conv);
    setConvs(updated);
    setNewName('');
    setShowNew(false);
    nav.navigate('Chat', { conversationId: conv.id, name: conv.name });
  };

  const renderItem = ({ item }: { item: Conversation }) => {
    const last = item.messages[item.messages.length - 1];
    return (
      <TouchableOpacity style={s.row} onPress={() => openChat(item)} onLongPress={() => longPress(item)}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{item.avatar}</Text>
        </View>
        <View style={s.info}>
          <View style={s.nameRow}>
            <Text style={s.name}>{item.name}</Text>
            <Text style={s.time}>{timeAgo(item.lastActivity)}</Text>
          </View>
          <Text style={s.preview} numberOfLines={1}>
            {last ? (last.from === 'me' ? '> ' : '< ') + last.text : '...'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║   ASCII  MESSENGER  v1    ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>
        <Text style={s.subhead}>  {convs.length} conversation{convs.length !== 1 ? 's' : ''}</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        <FlatList
          data={convs}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          style={s.list}
          ItemSeparatorComponent={() => <Text style={s.sep}>{'─'.repeat(42)}</Text>}
          ListEmptyComponent={<Text style={s.empty}>  [no conversations]</Text>}
        />

        <Text style={s.border}>╠══════════════════════════╣</Text>
        <TouchableOpacity style={s.newBtn} onPress={() => setShowNew(true)}>
          <Text style={s.newBtnText}>[+] NEW CONVERSATION</Text>
        </TouchableOpacity>
        <Text style={s.hint}>long-press to delete</Text>
        <Text style={s.border}>╚══════════════════════════╝</Text>

        {/* New conversation modal */}
        <Modal visible={showNew} transparent animationType="fade">
          <View style={s.overlay}>
            <View style={s.modal}>
              <Text style={s.modalTitle}>╔═ NEW CHAT ═╗</Text>
              <Text style={s.modalLabel}>CONTACT NAME:</Text>
              <TextInput
                style={s.modalInput}
                value={newName}
                onChangeText={setNewName}
                placeholder="enter name..."
                placeholderTextColor={C.greenDim}
                cursorColor={C.green}
                autoFocus
                onSubmitEditing={createConv}
              />
              <View style={s.modalBtns}>
                <TouchableOpacity onPress={() => { setShowNew(false); setNewName(''); }}>
                  <Text style={[s.modalBtn, { color: C.red }]}>[CANCEL]</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={createConv}>
                  <Text style={[s.modalBtn, { color: C.green }]}>[CREATE]</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  border:  { color: C.green, fontFamily: MONO, fontSize: 13, alignSelf: 'center' },
  title:   { color: C.green, fontFamily: MONO, fontSize: 13, alignSelf: 'center' },
  subhead: { color: C.greenDim, fontFamily: MONO, fontSize: 12, paddingVertical: 4 },
  list: { flex: 1 },
  row: { flexDirection: 'row', paddingVertical: 12, gap: 12, alignItems: 'center' },
  avatar: { width: 44, height: 44, borderWidth: 1, borderColor: C.green, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: C.green, fontFamily: MONO, fontSize: 14 },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  name: { color: C.green, fontFamily: MONO, fontSize: 16 },
  time: { color: C.greenDim, fontFamily: MONO, fontSize: 10 },
  preview: { color: C.gray, fontFamily: MONO, fontSize: 12, marginTop: 2 },
  sep: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  empty: { color: C.greenDim, fontFamily: MONO, fontSize: 14, paddingVertical: 24 },
  newBtn: { paddingVertical: 14, alignItems: 'center' },
  newBtnText: { color: C.amber, fontFamily: MONO, fontSize: 16 },
  hint: { color: C.gray, fontFamily: MONO, fontSize: 9, textAlign: 'center', paddingBottom: 4 },
  overlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'center', alignItems: 'center' },
  modal: { backgroundColor: '#0A0F0A', borderWidth: 1, borderColor: C.border, padding: 24, width: 300 },
  modalTitle: { color: C.green, fontFamily: MONO, fontSize: 13, marginBottom: 16, textAlign: 'center' },
  modalLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 12, marginBottom: 8 },
  modalInput: { color: C.green, fontFamily: MONO, fontSize: 16, borderBottomWidth: 1, borderBottomColor: C.green, paddingVertical: 4, marginBottom: 20 },
  modalBtns: { flexDirection: 'row', justifyContent: 'space-around' },
  modalBtn: { fontFamily: MONO, fontSize: 16 },
});
