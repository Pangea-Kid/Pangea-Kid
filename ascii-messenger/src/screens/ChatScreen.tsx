import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { loadConversations, addMessage, Conversation, Message } from '../utils/storage';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  amber: '#FFB000', gray: '#333333', grayLight: '#666666',
};

type Route = RouteProp<RootStackParams, 'Chat'>;

function fmtTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
}

export default function ChatScreen() {
  const route = useRoute<Route>();
  const { conversationId } = route.params;
  const [conv, setConv]     = useState<Conversation | null>(null);
  const [input, setInput]   = useState('');
  const listRef             = useRef<FlatList<Message>>(null);

  useFocusEffect(useCallback(() => {
    loadConversations().then(convs => {
      const found = convs.find(c => c.id === conversationId) ?? null;
      setConv(found);
    });
  }, [conversationId]));

  const send = async () => {
    const text = input.trim();
    if (!text || !conv) return;
    const msg: Message = { id: Date.now().toString(), text, from: 'me', timestamp: Date.now() };
    const updated = await addMessage(conv.id, msg);
    const updatedConv = updated.find(c => c.id === conversationId) ?? null;
    setConv(updatedConv);
    setInput('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const messages = conv?.messages ?? [];

  const renderMsg = ({ item }: { item: Message }) => {
    const isMe = item.from === 'me';
    return (
      <View style={[s.msgWrap, isMe ? s.msgWrapMe : s.msgWrapThem]}>
        {!isMe && <Text style={s.sender}>{conv?.name ?? 'them'}</Text>}
        <View style={[s.bubble, isMe ? s.bubbleMe : s.bubbleThem]}>
          <Text style={[s.bubbleText, isMe ? s.bubbleTextMe : s.bubbleTextThem]}>{item.text}</Text>
        </View>
        <Text style={s.msgTime}>{fmtTime(item.timestamp)}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={s.kav} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Status bar */}
        <View style={s.statusBar}>
          <Text style={s.statusText}>{'─'.repeat(42)}</Text>
          <Text style={s.statusOnline}>[OFFLINE — local chat only]</Text>
          <Text style={s.statusText}>{'─'.repeat(42)}</Text>
        </View>

        {/* Message list */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={renderMsg}
          style={s.list}
          contentContainerStyle={s.listContent}
          onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyText}>{'> no messages yet_'}</Text>
              <Text style={s.emptyHint}>{'  say hello!'}</Text>
            </View>
          }
        />

        {/* Input */}
        <View style={s.inputRow}>
          <Text style={s.prompt}>{'>>'}</Text>
          <TextInput
            style={s.input}
            value={input}
            onChangeText={setInput}
            placeholder="type message..."
            placeholderTextColor={C.greenDim}
            cursorColor={C.green}
            onSubmitEditing={send}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity onPress={send} style={s.sendBtn}>
            <Text style={s.sendText}>[SEND]</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  kav:  { flex: 1 },
  statusBar: { paddingHorizontal: 12, paddingTop: 4 },
  statusText: { color: C.greenDark, fontFamily: MONO, fontSize: 10 },
  statusOnline: { color: C.grayLight, fontFamily: MONO, fontSize: 11, textAlign: 'center' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 12, paddingVertical: 8 },
  msgWrap: { marginVertical: 4 },
  msgWrapMe:   { alignItems: 'flex-end' },
  msgWrapThem: { alignItems: 'flex-start' },
  sender: { color: C.greenDim, fontFamily: MONO, fontSize: 10, marginBottom: 2 },
  bubble: { maxWidth: '80%', paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1 },
  bubbleMe:   { backgroundColor: C.greenDark, borderColor: C.green },
  bubbleThem: { backgroundColor: C.gray, borderColor: C.grayLight },
  bubbleText: { fontFamily: MONO, fontSize: 14, lineHeight: 20 },
  bubbleTextMe:   { color: C.green },
  bubbleTextThem: { color: '#AAAAAA' },
  msgTime: { color: C.grayLight, fontFamily: MONO, fontSize: 9, marginTop: 2 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  emptyText: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  emptyHint: { color: C.gray, fontFamily: MONO, fontSize: 12, marginTop: 4 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.greenDark },
  prompt: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  input: { flex: 1, color: C.green, fontFamily: MONO, fontSize: 14, padding: 0 },
  sendBtn: { paddingHorizontal: 4 },
  sendText: { color: C.amber, fontFamily: MONO, fontSize: 14 },
});
