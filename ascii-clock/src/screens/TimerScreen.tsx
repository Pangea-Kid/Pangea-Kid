import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Platform, Alert } from 'react-native';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

const C = {
  bg: '#0C0C0C',
  green: '#00FF41',
  greenDim: '#009922',
  greenDark: '#003311',
  border: '#00FF41',
  amber: '#FFB000',
  red: '#FF3333',
};

function pad(n: number): string { return n.toString().padStart(2, '0'); }

type Mode = 'set' | 'running' | 'paused' | 'done';

export default function TimerScreen() {
  const [totalSecs, setTotalSecs]   = useState(0);
  const [remaining, setRemaining]   = useState(0);
  const [mode, setMode]             = useState<Mode>('set');
  const [setH, setSetH]             = useState(0);
  const [setM, setSetM]             = useState(5);
  const [setS, setSetS]             = useState(0);
  const intervalRef                 = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (mode === 'running') {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current!);
            setMode('done');
            Alert.alert('TIMER', '>> TIME\'S UP! <<');
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [mode]);

  const start = () => {
    const secs = setH * 3600 + setM * 60 + setS;
    if (secs === 0) return;
    setTotalSecs(secs);
    setRemaining(secs);
    setMode('running');
  };

  const resume = () => setMode('running');
  const pause  = () => setMode('paused');
  const reset  = () => { setMode('set'); setRemaining(0); setTotalSecs(0); };

  const h = Math.floor(remaining / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const sc = remaining % 60;

  const pct = totalSecs > 0 ? ((totalSecs - remaining) / totalSecs) : 0;
  const filled = Math.floor(pct * 26);

  const Adj = ({ label, onInc, onDec, val }: { label: string; onInc: () => void; onDec: () => void; val: number }) => (
    <View style={s.adjCol}>
      <Btn label="[+]" onPress={onInc} type="sp" />
      <Text style={s.adjVal}>{pad(val)}</Text>
      <Text style={s.adjLabel}>{label}</Text>
      <Btn label="[-]" onPress={onDec} type="sp" />
    </View>
  );

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║       ASCII  TIMER        ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        {mode === 'set' ? (
          <View style={s.setRow}>
            <Adj label="HH" val={setH}
              onInc={() => setSetH(v => Math.min(v + 1, 23))}
              onDec={() => setSetH(v => Math.max(v - 1, 0))} />
            <Text style={s.colon}>:</Text>
            <Adj label="MM" val={setM}
              onInc={() => setSetM(v => (v + 1) % 60)}
              onDec={() => setSetM(v => (v - 1 + 60) % 60)} />
            <Text style={s.colon}>:</Text>
            <Adj label="SS" val={setS}
              onInc={() => setSetS(v => (v + 1) % 60)}
              onDec={() => setSetS(v => (v - 1 + 60) % 60)} />
          </View>
        ) : (
          <View style={s.clockBox}>
            <Text style={[s.timeText, mode === 'done' && { color: C.red }]}>
              {pad(h)}:{pad(m)}:{pad(sc)}
            </Text>
            <View style={s.barRow}>
              <Text style={s.bar}>{'[' + '█'.repeat(filled) + '░'.repeat(26 - filled) + ']'}</Text>
            </View>
            <Text style={s.statusText}>{mode.toUpperCase()}</Text>
          </View>
        )}

        <Text style={s.border}>╠══════════════════════════╣</Text>

        <View style={s.btnRow}>
          {mode === 'set'     && <Btn label="[START]" onPress={start}  type="eq" />}
          {mode === 'running' && <Btn label="[PAUSE]" onPress={pause}  type="op" />}
          {mode === 'paused'  && <Btn label="[RESUME]" onPress={resume} type="eq" />}
          {(mode === 'paused' || mode === 'done') && <Btn label="[RESET]" onPress={reset} type="sp" />}
        </View>

        <Text style={s.border}>╚══════════════════════════╝</Text>
      </View>
    </SafeAreaView>
  );
}

function Btn({ label, onPress, type = 'num' }: { label: string; onPress: () => void; type?: string }) {
  const [down, setDown] = useState(false);
  const bg = down ? C.green : (type === 'eq' ? C.greenDark : type === 'op' ? '#1A0000' : '#0A1A0A');
  const fg = down ? C.bg : (type === 'eq' ? C.green : type === 'op' ? C.red : C.green);
  return (
    <TouchableOpacity
      style={[s.btn, { backgroundColor: bg, borderColor: fg }]}
      onPressIn={() => setDown(true)} onPressOut={() => setDown(false)}
      onPress={onPress} activeOpacity={1}
    >
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 24, alignItems: 'center', justifyContent: 'center' },
  border: { color: C.green, fontFamily: MONO, fontSize: 13 },
  title:  { color: C.green, fontFamily: MONO, fontSize: 13 },
  setRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 20 },
  adjCol: { alignItems: 'center', gap: 8, marginHorizontal: 8 },
  adjVal: { color: C.green, fontFamily: MONO, fontSize: 40 },
  adjLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  colon: { color: C.green, fontFamily: MONO, fontSize: 40, marginBottom: 20 },
  clockBox: { alignItems: 'center', paddingVertical: 20 },
  timeText: { color: C.green, fontFamily: MONO, fontSize: 56, letterSpacing: 4 },
  barRow: { marginTop: 12 },
  bar: { color: C.green, fontFamily: MONO, fontSize: 13 },
  statusText: { color: C.amber, fontFamily: MONO, fontSize: 13, marginTop: 8 },
  btnRow: { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderRadius: 2 },
  btnText: { fontFamily: MONO, fontSize: 16 },
});
