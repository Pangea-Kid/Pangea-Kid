import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Message {
  id: string;
  text: string;
  from: 'me' | 'them';
  timestamp: number;
}

export interface Conversation {
  id: string;
  name: string;
  avatar: string;     // initials e.g. "JD"
  messages: Message[];
  lastActivity: number;
}

const KEY = 'ascii_messenger_v1';

export async function loadConversations(): Promise<Conversation[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return getDefaultConversations();
  return JSON.parse(raw);
}

export async function saveConversations(convs: Conversation[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(convs));
}

export async function addMessage(convId: string, msg: Message): Promise<Conversation[]> {
  const convs = await loadConversations();
  const updated = convs.map(c => {
    if (c.id !== convId) return c;
    return { ...c, messages: [...c.messages, msg], lastActivity: msg.timestamp };
  });
  updated.sort((a, b) => b.lastActivity - a.lastActivity);
  await saveConversations(updated);
  return updated;
}

export async function addConversation(conv: Conversation): Promise<Conversation[]> {
  const convs = await loadConversations();
  const updated = [conv, ...convs];
  await saveConversations(updated);
  return updated;
}

export async function deleteConversation(id: string): Promise<Conversation[]> {
  const convs = await loadConversations();
  const updated = convs.filter(c => c.id !== id);
  await saveConversations(updated);
  return updated;
}

function getDefaultConversations(): Conversation[] {
  return [
    {
      id: 'demo-1',
      name: 'Alice',
      avatar: 'AL',
      lastActivity: Date.now() - 60000,
      messages: [
        { id: '1', text: 'hey, is this ASCII messenger?', from: 'them', timestamp: Date.now() - 120000 },
        { id: '2', text: 'yes! welcome to the terminal age', from: 'me', timestamp: Date.now() - 60000 },
      ],
    },
    {
      id: 'demo-2',
      name: 'Bob',
      avatar: 'BO',
      lastActivity: Date.now() - 3600000,
      messages: [
        { id: '1', text: 'this is pretty cool', from: 'them', timestamp: Date.now() - 3600000 },
      ],
    },
  ];
}
