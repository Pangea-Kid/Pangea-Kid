import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, Platform,
  ScrollView, TouchableOpacity, Linking, ActivityIndicator,
} from 'react-native';
import * as Contacts from 'expo-contacts';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  amber: '#FFB000', gray: '#444444', red: '#FF3333', blue: '#4499FF',
};

type Route = RouteProp<RootStackParams, 'ContactDetail'>;

export default function ContactDetailScreen() {
  const route = useRoute<Route>();
  const { contactId } = route.params;
  const [contact, setContact] = useState<Contacts.Contact | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Contacts.getContactByIdAsync(contactId, [
      Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails,
      Contacts.Fields.Addresses, Contacts.Fields.Birthday, Contacts.Fields.Note,
      Contacts.Fields.Company,
    ]).then(c => {
      setContact(c ?? null);
      setLoading(false);
    });
  }, [contactId]);

  if (loading) return (
    <SafeAreaView style={s.safe}>
      <View style={s.center}><ActivityIndicator color={C.green} /></View>
    </SafeAreaView>
  );

  if (!contact) return (
    <SafeAreaView style={s.safe}>
      <View style={s.center}><Text style={s.error}>[contact not found]</Text></View>
    </SafeAreaView>
  );

  const initials = ((contact.firstName ?? '?')[0] ?? '?').toUpperCase() +
                   ((contact.lastName ?? '')[0] ?? '').toUpperCase();

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={s.scroll} contentContainerStyle={s.container}>
        {/* Avatar */}
        <View style={s.avatarWrap}>
          <View style={s.avatar}><Text style={s.avatarText}>{initials}</Text></View>
          <Text style={s.name}>{contact.name ?? '(no name)'}</Text>
          {contact.company && <Text style={s.company}>{contact.company}</Text>}
        </View>

        <Text style={s.divider}>{'═'.repeat(36)}</Text>

        {/* Phone numbers */}
        {contact.phoneNumbers && contact.phoneNumbers.length > 0 && (
          <Section title="PHONE">
            {contact.phoneNumbers.map((p, i) => (
              <TouchableOpacity key={i} onPress={() => Linking.openURL(`tel:${p.number}`)}>
                <Row label={p.label?.toUpperCase() ?? 'PHONE'} val={p.number ?? ''} valColor={C.blue} />
              </TouchableOpacity>
            ))}
          </Section>
        )}

        {/* Emails */}
        {contact.emails && contact.emails.length > 0 && (
          <Section title="EMAIL">
            {contact.emails.map((e, i) => (
              <TouchableOpacity key={i} onPress={() => Linking.openURL(`mailto:${e.email}`)}>
                <Row label={e.label?.toUpperCase() ?? 'EMAIL'} val={e.email ?? ''} valColor={C.blue} />
              </TouchableOpacity>
            ))}
          </Section>
        )}

        {/* Addresses */}
        {contact.addresses && contact.addresses.length > 0 && (
          <Section title="ADDRESS">
            {contact.addresses.map((a, i) => (
              <Row key={i} label={a.label?.toUpperCase() ?? 'ADDR'}
                val={[a.street, a.city, a.region, a.postalCode, a.country].filter(Boolean).join(', ')} />
            ))}
          </Section>
        )}

        {/* Birthday */}
        {contact.birthday && (
          <Section title="BIRTHDAY">
            <Row label="DATE" val={`${contact.birthday.year ?? '??'}-${String(contact.birthday.month ?? '??').padStart(2,'0')}-${String(contact.birthday.day ?? '??').padStart(2,'0')}`} />
          </Section>
        )}

        {/* Note */}
        {contact.note && (
          <Section title="NOTE">
            <Text style={s.note}>{contact.note}</Text>
          </Section>
        )}

        <Text style={s.divider}>{'─'.repeat(36)}</Text>
        <Text style={s.hint}>tap phone/email to open dialer/mail</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={ss.section}>
      <Text style={ss.sectionTitle}>── {title} {'─'.repeat(Math.max(0, 24 - title.length))}</Text>
      {children}
    </View>
  );
}

function Row({ label, val, valColor }: { label: string; val: string; valColor?: string }) {
  return (
    <View style={ss.row}>
      <Text style={ss.label}>{label.padEnd(8)}: </Text>
      <Text style={[ss.val, valColor ? { color: valColor } : {}]} numberOfLines={2}>{val}</Text>
    </View>
  );
}

const MONO_ = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const ss = StyleSheet.create({
  section: { marginTop: 8, marginBottom: 4 },
  sectionTitle: { color: C.greenDim, fontFamily: MONO_, fontSize: 11, marginBottom: 6 },
  row: { flexDirection: 'row', paddingVertical: 4 },
  label: { color: C.greenDim, fontFamily: MONO_, fontSize: 12, width: 90 },
  val:   { color: C.green, fontFamily: MONO_, fontSize: 13, flex: 1 },
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  container: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: C.red, fontFamily: MONO, fontSize: 16 },
  avatarWrap: { alignItems: 'center', paddingVertical: 20 },
  avatar: { width: 80, height: 80, borderWidth: 2, borderColor: C.green, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { color: C.green, fontFamily: MONO, fontSize: 28 },
  name: { color: C.amber, fontFamily: MONO, fontSize: 22 },
  company: { color: C.greenDim, fontFamily: MONO, fontSize: 13, marginTop: 4 },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11, marginVertical: 8 },
  note: { color: C.green, fontFamily: MONO, fontSize: 13, lineHeight: 20 },
  hint: { color: C.gray, fontFamily: MONO, fontSize: 10, textAlign: 'center', marginTop: 8 },
});
