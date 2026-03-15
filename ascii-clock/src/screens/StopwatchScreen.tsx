import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Platform, ScrollView } from 'react-native';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922',
  greenDark: '#003311', border: '#00FF41', amber: '#FFB000', red: '#FF3333',
};

function pad(n: number, len = 2): string { return n.toString().padStart(len, '0'); }

function msToStr(ms: number): string {
  const centis = Math.floor((ms % 1000) / 10);
  const secs   = Math.floor(ms / 1000) % 60;
  const mins   = Math.floor(ms / 60000) % 60;
  const hrs    = Math.floor(ms / 3600000);
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}.${pad(centis)}`;
}

export default function StopwatchScreen() {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps]       = useState<number[]>([]);
  const [lastLap, setLastLap] = useState(0);
  const startRef              = useRef<number>(0);
  const baseRef               = useRef<number>(0);
  const rafRef                = useRef<number>(0);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now();
      const tick = () => {
        setElapsed(baseRef.current + (Date.now() - startRef.current));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafRef.current);
      baseRef.current = elapsed;
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [running]);

  const startStop = () => setRunning(r => !r);

  const lap = () => {
    const lapTime = elapsed - lastLap;
    setLaps(prev => [lapTime, ...prev]);
    setLastLap(elapsed);
  };

  const reset = () => {
    setRunning(false);
    setElapsed(0);
    setLaps([]);
    setLastLap(0);
    baseRef.current = 0;
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║     ASCII  STOPWATCH      ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        <View style={s.display}>
          <Text style={s.time}>{msToStr(elapsed)}</Text>
          {laps.length > 0 && (
            <Text style={s.lapTime}>LAP {laps.length + 1}: +{msToStr(elapsed - lastLap)}</Text>
          )}
        </View>

        <Text style={s.border}>╠══════════════════════════╣</Text>

        <View style={s.btnRow}>
          <Btn label={running ? '[STOP ]' : '[START]'} onPress={startStop} type={running ? 'red' : 'eq'} />
          {running && <Btn label="[ LAP ]" onPress={lap} type="sp" />}
          {!running && elapsed > 0 && <Btn label="[RESET]" onPress={reset} type="sp" />}
        </View>

        {laps.length > 0 && (
          <>
            <Text style={s.border}>╠══════════════════════════╣</Text>
            <Text style={s.lapHeader}>  #   LAP TIME     TOTAL</Text>
            <Text style={s.border}>╠══════════════════════════╣</Text>
            <ScrollView style={s.lapList} showsVerticalScrollIndicator={false}>
              {laps.map((lapMs, i) => {
                const lapNum = laps.length - i;
                const total = laps.slice(i).reduce((a, b) => a + b, 0) + (elapsed - lastLap);
                return (
                  <Text key={i} style={[s.lapRow, i === 0 && { color: C.amber }]}>
                    {`  ${pad(lapNum)}  ${msToStr(lapMs)}  `}
                  </Text>
                );
              })}
            </ScrollView>
          </>
        )}

        <Text style={s.border}>╚══════════════════════════╝</Text>
      </View>
    </SafeAreaView>
  );
}

function Btn({ label, onPress, type = 'num' }: { label: string; onPress: () => void; type?: string }) {
  const [down, setDown] = useState(false);
  const isRed = type === 'red';
  const bg = down ? (isRed ? C.red : C.green) : (isRed ? '#1A0000' : type === 'eq' ? C.greenDark : '#0A1A0A');
  const fg = down ? C.bg : (isRed ? C.red : C.green);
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
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 24, alignItems: 'center' },
  border: { color: C.green, fontFamily: MONO, fontSize: 13 },
  title:  { color: C.green, fontFamily: MONO, fontSize: 13 },
  display: { alignItems: 'center', paddingVertical: 24 },
  time: { color: C.green, fontFamily: MONO, fontSize: 42, letterSpacing: 2 },
  lapTime: { color: C.amber, fontFamily: MONO, fontSize: 14, marginTop: 8 },
  btnRow: { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  btn: { paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderRadius: 2 },
  btnText: { fontFamily: MONO, fontSize: 16 },
  lapHeader: { color: C.greenDim, fontFamily: MONO, fontSize: 12, alignSelf: 'stretch' },
  lapList: { flex: 1, alignSelf: 'stretch' },
  lapRow: { color: C.green, fontFamily: MONO, fontSize: 13, paddingVertical: 2 },
});
