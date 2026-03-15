import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform } from 'react-native';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

const C = {
  bg: '#0C0C0C',
  green: '#00FF41',
  greenDim: '#009922',
  border: '#00FF41',
  amber: '#FFB000',
};

function pad(n: number, len = 2): string {
  return n.toString().padStart(len, '0');
}

function getDateString(d: Date): string {
  const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
                  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  return `${days[d.getDay()]}  ${pad(d.getDate())} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function ClockScreen() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const h = pad(now.getHours());
  const m = pad(now.getMinutes());
  const sec = pad(now.getSeconds());
  const blink = now.getSeconds() % 2 === 0;

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║       ASCII  CLOCK        ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        <View style={s.clockBox}>
          <Text style={s.timeText}>
            {h}<Text style={{ opacity: blink ? 1 : 0.2 }}>:</Text>{m}<Text style={{ opacity: blink ? 1 : 0.2 }}>:</Text>{sec}
          </Text>
        </View>

        <Text style={s.border}>╠══════════════════════════╣</Text>
        <Text style={s.dateText}>  {getDateString(now)}  </Text>

        {/* Timezone */}
        <Text style={s.tzText}>  TZ: {Intl.DateTimeFormat().resolvedOptions().timeZone}  </Text>

        {/* Decorative progress bar for seconds */}
        <Text style={s.border}>╠══════════════════════════╣</Text>
        <View style={s.progressRow}>
          <Text style={s.progressLabel}>SEC </Text>
          <Text style={s.progressBar}>
            {'[' + '█'.repeat(Math.floor(now.getSeconds() / 2)) + '░'.repeat(30 - Math.floor(now.getSeconds() / 2)) + ']'}
          </Text>
        </View>
        <Text style={s.border}>╚══════════════════════════╝</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  border: { color: C.green, fontFamily: MONO, fontSize: 13 },
  title:  { color: C.green, fontFamily: MONO, fontSize: 13 },
  clockBox: {
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  timeText: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 64,
    letterSpacing: 4,
    textShadowColor: '#00FF4166',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  dateText: {
    color: C.amber,
    fontFamily: MONO,
    fontSize: 16,
    letterSpacing: 2,
    paddingVertical: 8,
  },
  tzText: {
    color: C.greenDim,
    fontFamily: MONO,
    fontSize: 12,
    paddingBottom: 8,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  progressLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  progressBar:  { color: C.green, fontFamily: MONO, fontSize: 11 },
});
