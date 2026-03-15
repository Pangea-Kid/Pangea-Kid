import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, TextInput, Platform, ActivityIndicator,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  amber: '#FFB000', gray: '#444444', red: '#FF3333',
};

type Nav = NativeStackNavigationProp<RootStackParams, 'ContactList'>;

export default function ContactListScreen() {
  const nav = useNavigation<Nav>();
  const [contacts, setContacts]   = useState<Contacts.Contact[]>([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);
  const [denied, setDenied]       = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') { setDenied(true); setLoading(false); return; }
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails],
        sort: Contacts.SortTypes.LastName,
      });
      setContacts(data);
      setLoading(false);
    })();
  }, []);

  const filtered = search
    ? contacts.filter(c => (c.name ?? '').toLowerCase().includes(search.toLowerCase()))
    : contacts;

  const grouped: Record<string, Contacts.Contact[]> = {};
  filtered.forEach(c => {
    const letter = (c.lastName ?? c.firstName ?? '?')[0]?.toUpperCase() ?? '#';
    if (!grouped[letter]) grouped[letter] = [];
    grouped[letter].push(c);
  });
  const sections = Object.keys(grouped).sort().map(key => ({ key, data: grouped[key] }));

  if (loading) return (
    <SafeAreaView style={s.safe}>
      <View style={s.center}>
        <ActivityIndicator color={C.green} />
        <Text style={s.loadingText}>loading contacts...</Text>
      </View>
    </SafeAreaView>
  );

  if (denied) return (
    <SafeAreaView style={s.safe}>
      <View style={s.center}>
        <Text style={s.errorText}>{'[ACCESS DENIED]'}</Text>
        <Text style={s.errorHint}>{'grant Contacts permission\nin Android Settings'}</Text>
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Search */}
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
        <Text style={s.count}>{filtered.length} contacts</Text>
        <Text style={s.divider}>{'─'.repeat(42)}</Text>

        <FlatList
          data={sections}
          keyExtractor={item => item.key}
          style={s.list}
          renderItem={({ item: section }) => (
            <View>
              <Text style={s.sectionHeader}>[{section.key}]</Text>
              {section.data.map(contact => (
                <TouchableOpacity
                  key={contact.id}
                  style={s.row}
                  onPress={() => nav.navigate('ContactDetail', { contactId: contact.id ?? '' })}
                >
                  <View style={s.avatar}>
                    <Text style={s.avatarText}>
                      {((contact.firstName ?? '?')[0] ?? '?').toUpperCase()}
                      {((contact.lastName ?? '')[0] ?? '').toUpperCase()}
                    </Text>
                  </View>
                  <View style={s.info}>
                    <Text style={s.contactName}>{contact.name ?? '(no name)'}</Text>
                    {contact.phoneNumbers && contact.phoneNumbers[0] && (
                      <Text style={s.contactNum}>{contact.phoneNumbers[0].number}</Text>
                    )}
                  </View>
                  <Text style={s.arrow}>&gt;</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          ListEmptyComponent={<Text style={s.empty}>[no contacts found]</Text>}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: C.greenDim, fontFamily: MONO, fontSize: 14 },
  errorText: { color: C.red, fontFamily: MONO, fontSize: 18 },
  errorHint: { color: C.gray, fontFamily: MONO, fontSize: 13, textAlign: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  searchIcon: { color: C.greenDim, fontFamily: MONO, fontSize: 13 },
  searchInput: { flex: 1, color: C.green, fontFamily: MONO, fontSize: 13, padding: 0 },
  clearBtn: { color: C.red, fontFamily: MONO, fontSize: 13, paddingHorizontal: 8 },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  count: { color: C.greenDim, fontFamily: MONO, fontSize: 11, paddingVertical: 4 },
  list: { flex: 1 },
  sectionHeader: { color: C.amber, fontFamily: MONO, fontSize: 13, paddingVertical: 6, paddingTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
  avatar: { width: 40, height: 40, borderWidth: 1, borderColor: C.green, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: C.green, fontFamily: MONO, fontSize: 12 },
  info: { flex: 1 },
  contactName: { color: C.green, fontFamily: MONO, fontSize: 15 },
  contactNum:  { color: C.greenDim, fontFamily: MONO, fontSize: 12 },
  arrow: { color: C.greenDim, fontFamily: MONO, fontSize: 14 },
  empty: { color: C.greenDim, fontFamily: MONO, fontSize: 14, paddingVertical: 24 },
});
