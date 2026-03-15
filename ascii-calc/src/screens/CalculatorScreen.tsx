import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  Dimensions,
} from 'react-native';

const C = {
  bg: '#0C0C0C',
  bgAlt: '#111111',
  green: '#00FF41',
  greenDim: '#00BB30',
  greenDark: '#003311',
  amber: '#FFB000',
  gray: '#444444',
  border: '#00FF41',
  red: '#FF3333',
};

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

type CalcOp = '+' | '-' | '*' | '/' | null;

interface State {
  display: string;
  expr: string;
  prev: number | null;
  op: CalcOp;
  waiting: boolean;
}

const INIT: State = {
  display: '0',
  expr: '',
  prev: null,
  op: null,
  waiting: false,
};

function compute(a: number, op: CalcOp, b: number): number {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '*') return a * b;
  if (op === '/') return b !== 0 ? a / b : NaN;
  return b;
}

function fmt(n: number): string {
  if (isNaN(n)) return 'ERR';
  if (!isFinite(n)) return n > 0 ? '+INF' : '-INF';
  const s = n.toString();
  if (s.length > 12) return parseFloat(n.toPrecision(9)).toString();
  return s;
}

export default function CalculatorScreen() {
  const [state, setState] = useState<State>(INIT);

  const pressNum = useCallback((n: string) => {
    setState(prev => {
      if (prev.waiting) return { ...prev, display: n, waiting: false };
      const d = prev.display === '0' ? n : prev.display + n;
      if (d.length > 12) return prev;
      return { ...prev, display: d };
    });
  }, []);

  const pressDot = useCallback(() => {
    setState(prev => {
      if (prev.waiting) return { ...prev, display: '0.', waiting: false };
      if (prev.display.includes('.')) return prev;
      return { ...prev, display: prev.display + '.' };
    });
  }, []);

  const pressOp = useCallback((op: CalcOp) => {
    setState(prev => {
      const cur = parseFloat(prev.display);
      if (prev.prev !== null && !prev.waiting) {
        const result = compute(prev.prev, prev.op, cur);
        const r = fmt(result);
        return { display: r, expr: r + ' ' + op, prev: result, op, waiting: true };
      }
      return { ...prev, expr: prev.display + ' ' + op, prev: cur, op, waiting: true };
    });
  }, []);

  const pressEq = useCallback(() => {
    setState(prev => {
      if (prev.op === null || prev.prev === null) return prev;
      const cur = parseFloat(prev.display);
      const result = compute(prev.prev, prev.op, cur);
      return { display: fmt(result), expr: '', prev: null, op: null, waiting: true };
    });
  }, []);

  const pressClear = useCallback(() => setState(INIT), []);

  const pressSign = useCallback(() => {
    setState(prev => ({ ...prev, display: fmt(parseFloat(prev.display) * -1) }));
  }, []);

  const pressPct = useCallback(() => {
    setState(prev => ({ ...prev, display: fmt(parseFloat(prev.display) / 100) }));
  }, []);

  const pressDel = useCallback(() => {
    setState(prev => {
      if (prev.waiting || prev.display.length <= 1) return { ...prev, display: '0' };
      return { ...prev, display: prev.display.slice(0, -1) };
    });
  }, []);

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={s.headerBorder}>╔══════════════════════╗</Text>
          <Text style={s.headerTitle}>║    ASCII  CALC  v1   ║</Text>
          <Text style={s.headerBorder}>╠══════════════════════╣</Text>
        </View>

        {/* ── Display ── */}
        <View style={s.display}>
          <Text style={s.expr} numberOfLines={1}>{state.expr || ' '}</Text>
          <Text style={s.displayNum} numberOfLines={1} adjustsFontSizeToFit>
            {state.display}
          </Text>
        </View>

        {/* ── Divider ── */}
        <Text style={s.divider}>╠══════════════════════╣</Text>

        {/* ── Buttons ── */}
        <View style={s.grid}>
          {/* Row 1 */}
          <View style={s.row}>
            <Btn label="AC"  onPress={pressClear} type="sp" />
            <Btn label="+/-" onPress={pressSign}  type="sp" />
            <Btn label="%"   onPress={pressPct}   type="sp" />
            <Btn label="/"   onPress={() => pressOp('/')} type="op" />
          </View>
          {/* Row 2 */}
          <View style={s.row}>
            <Btn label="7" onPress={() => pressNum('7')} />
            <Btn label="8" onPress={() => pressNum('8')} />
            <Btn label="9" onPress={() => pressNum('9')} />
            <Btn label="x" onPress={() => pressOp('*')} type="op" />
          </View>
          {/* Row 3 */}
          <View style={s.row}>
            <Btn label="4" onPress={() => pressNum('4')} />
            <Btn label="5" onPress={() => pressNum('5')} />
            <Btn label="6" onPress={() => pressNum('6')} />
            <Btn label="-" onPress={() => pressOp('-')} type="op" />
          </View>
          {/* Row 4 */}
          <View style={s.row}>
            <Btn label="1" onPress={() => pressNum('1')} />
            <Btn label="2" onPress={() => pressNum('2')} />
            <Btn label="3" onPress={() => pressNum('3')} />
            <Btn label="+" onPress={() => pressOp('+')} type="op" />
          </View>
          {/* Row 5 */}
          <View style={s.row}>
            <Btn label="DEL" onPress={pressDel} type="sp" />
            <Btn label="0"   onPress={() => pressNum('0')} />
            <Btn label="."   onPress={pressDot} />
            <Btn label="="   onPress={pressEq}  type="eq" />
          </View>
        </View>

        <Text style={s.footer}>╚══════════════════════╝</Text>
      </View>
    </SafeAreaView>
  );
}

// ── Button component ──────────────────────────────────────────────────────────

type BtnType = 'num' | 'op' | 'sp' | 'eq';

function Btn({ label, onPress, type = 'num' }: {
  label: string;
  onPress: () => void;
  type?: BtnType;
}) {
  const [down, setDown] = useState(false);

  const bg = (() => {
    if (down) return C.green;
    if (type === 'op') return C.greenDark;
    if (type === 'eq') return C.greenDark;
    if (type === 'sp') return '#0A1A0A';
    return C.bg;
  })();

  const fg = down ? C.bg : (type === 'eq' ? C.amber : C.green);

  return (
    <TouchableOpacity
      style={[s.btn, { backgroundColor: bg, borderColor: type === 'eq' ? C.amber : C.border }]}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
      onPress={onPress}
      activeOpacity={1}
    >
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const { width } = Dimensions.get('window');

const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 4,
  },
  header: {
    alignItems: 'center',
    marginBottom: 0,
  },
  headerBorder: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 14,
    letterSpacing: 0,
  },
  headerTitle: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 14,
    letterSpacing: 0,
  },
  display: {
    backgroundColor: '#060F06',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 80,
    justifyContent: 'flex-end',
  },
  expr: {
    color: C.greenDim,
    fontFamily: MONO,
    fontSize: 13,
    textAlign: 'right',
  },
  displayNum: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 42,
    textAlign: 'right',
    minHeight: 50,
  },
  divider: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  grid: {
    flex: 1,
    gap: 6,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  btn: {
    flex: 1,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 2,
  },
  btnText: {
    fontFamily: MONO,
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
});
