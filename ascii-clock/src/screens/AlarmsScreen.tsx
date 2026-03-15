import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Platform,
  ScrollView, Modal, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', bgModal: '#0A0F0A',
  green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  border: '#00FF41', amber: '#FFB000', red: '#FF3333', gray: '#444444',
};

interface Alarm {
  id: string;
  hour: number;
  minute: number;
  label: string;
  enabled: boolean;
}

function pad(n: number): string { return n.toString().padStart(2, '0'); }
const STORAGE_KEY = 'ascii_clock_alarms';

export default function AlarmsScreen() {
  const [alarms, setAlarms]       = useState<Alarm[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editH, setEditH]         = useState(7);
  const [editM, setEditM]         = useState(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) setAlarms(JSON.parse(raw));
    });
  }, []);

  const save = (updated: Alarm[]) => {
    setAlarms(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const addAlarm = () => {
    const alarm: Alarm = {
      id: Date.now().toString(),
      hour: editH,
      minute: editM,
      label: `ALARM ${alarms.length + 1}`,
      enabled: true,
    };
    save([...alarms, alarm]);
    setShowModal(false);
  };

  const toggleAlarm = (id: string) => {
    save(alarms.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a));
  };

  const deleteAlarm = (id: string) => {
    Alert.alert('DELETE', 'Remove this alarm?', [
      { text: 'CANCEL', style: 'cancel' },
      { text: 'DELETE', onPress: () => save(alarms.filter(a => a.id !== id)) },
    ]);
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║       ASCII  ALARMS       ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        <ScrollView style={s.list} showsVerticalScrollIndicator={false}>
          {alarms.length === 0 && (
            <Text style={s.empty}>  [no alarms set]</Text>
          )}
          {alarms.map(alarm => (
            <View key={alarm.id} style={s.alarmRow}>
              <TouchableOpacity onPress={() => toggleAlarm(alarm.id)} style={s.alarmMain}>
                <Text style={[s.alarmTime, !alarm.enabled && { color: C.gray }]}>
                  {pad(alarm.hour)}:{pad(alarm.minute)}
                </Text>
                <Text style={[s.alarmLabel, !alarm.enabled && { color: C.gray }]}>
                  {alarm.label}
                </Text>
                <Text style={[s.toggle, { color: alarm.enabled ? C.green : C.gray }]}>
                  {alarm.enabled ? '[ON ]' : '[OFF]'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteAlarm(alarm.id)} style={s.deleteBtn}>
                <Text style={s.deleteTxt}>[X]</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <Text style={s.border}>╠══════════════════════════╣</Text>
        <TouchableOpacity style={s.addBtn} onPress={() => setShowModal(true)}>
          <Text style={s.addBtnText}>[+] ADD NEW ALARM</Text>
        </TouchableOpacity>
        <Text style={s.border}>╚══════════════════════════╝</Text>

        {/* ── Modal ── */}
        <Modal visible={showModal} transparent animationType="fade">
          <View style={s.overlay}>
            <View style={s.modal}>
              <Text style={s.modalTitle}>╔═ SET ALARM ═╗</Text>
              <View style={s.timeRow}>
                <AdjCol label="HR" val={editH}
                  onInc={() => setEditH(v => (v + 1) % 24)}
                  onDec={() => setEditH(v => (v - 1 + 24) % 24)} />
                <Text style={s.colon}>:</Text>
                <AdjCol label="MIN" val={editM}
                  onInc={() => setEditM(v => (v + 1) % 60)}
                  onDec={() => setEditM(v => (v - 1 + 60) % 60)} />
              </View>
              <View style={s.modalBtns}>
                <TouchableOpacity style={s.modalBtn} onPress={() => setShowModal(false)}>
                  <Text style={[s.modalBtnText, { color: C.red }]}>[CANCEL]</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[s.modalBtn, { borderColor: C.green }]} onPress={addAlarm}>
                  <Text style={[s.modalBtnText, { color: C.green }]}>[SET]</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

function AdjCol({ label, val, onInc, onDec }: { label: string; val: number; onInc: () => void; onDec: () => void }) {
  return (
    <View style={s.adjCol}>
      <TouchableOpacity onPress={onInc}><Text style={s.adjArrow}>[+]</Text></TouchableOpacity>
      <Text style={s.adjNum}>{pad(val)}</Text>
      <Text style={s.adjLabel}>{label}</Text>
      <TouchableOpacity onPress={onDec}><Text style={s.adjArrow}>[-]</Text></TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 24 },
  border: { color: C.green, fontFamily: MONO, fontSize: 13 },
  title:  { color: C.green, fontFamily: MONO, fontSize: 13 },
  list:   { flex: 1 },
  empty:  { color: C.greenDim, fontFamily: MONO, fontSize: 14, paddingVertical: 20 },
  alarmRow: {
    flexDirection: 'row', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: C.greenDark,
    paddingVertical: 12,
  },
  alarmMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  alarmTime:  { color: C.green, fontFamily: MONO, fontSize: 28, width: 90 },
  alarmLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 12, flex: 1 },
  toggle:     { fontFamily: MONO, fontSize: 14 },
  deleteBtn:  { padding: 8 },
  deleteTxt:  { color: C.red, fontFamily: MONO, fontSize: 14 },
  addBtn: { paddingVertical: 14, alignItems: 'center' },
  addBtnText: { color: C.amber, fontFamily: MONO, fontSize: 16 },
  overlay: { flex: 1, backgroundColor: '#00000088', justifyContent: 'center', alignItems: 'center' },
  modal: { backgroundColor: C.bgModal, borderWidth: 1, borderColor: C.border, padding: 24, minWidth: 280 },
  modalTitle: { color: C.green, fontFamily: MONO, fontSize: 14, marginBottom: 16, textAlign: 'center' },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  adjCol: { alignItems: 'center', gap: 8 },
  adjArrow: { color: C.green, fontFamily: MONO, fontSize: 18 },
  adjNum: { color: C.green, fontFamily: MONO, fontSize: 48 },
  adjLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  colon: { color: C.green, fontFamily: MONO, fontSize: 48, marginBottom: 16 },
  modalBtns: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 20 },
  modalBtn: { paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: C.red },
  modalBtnText: { fontFamily: MONO, fontSize: 16 },
});
