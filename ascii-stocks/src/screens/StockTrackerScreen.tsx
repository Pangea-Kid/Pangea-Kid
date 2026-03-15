import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Modal,
  Alert,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Theme ─────────────────────────────────────────────────────────────────────

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

const C = {
  bg:         '#0C0C0C',
  bgAlt:      '#0F110F',
  bgModal:    '#0A0F0A',
  green:      '#00FF41',
  greenDim:   '#009922',
  greenDark:  '#003311',
  amber:      '#FFB000',
  red:        '#FF3333',
  redDark:    '#330000',
  gray:       '#444444',
  grayLight:  '#777777',
  border:     '#00FF41',
};

// ── Types ─────────────────────────────────────────────────────────────────────

interface Position {
  ticker: string;   // e.g. "AAPL"
  shares: number;   // e.g. 10
}

interface Quote {
  ticker:       string;
  name:         string;
  price:        number;
  change:       number;
  changePct:    number;
  prevClose:    number;
  currency:     string;
  marketState:  string;  // "REGULAR" | "PRE" | "POST" | "CLOSED"
}

type QuoteMap = Record<string, Quote | 'error'>;

// ── Storage ───────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'ascii_stocks_v1';

async function loadPositions(): Promise<Position[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  return JSON.parse(raw) as Position[];
}

async function savePositions(positions: Position[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
}

// ── Yahoo Finance API ─────────────────────────────────────────────────────────
// Uses Yahoo Finance's free public quote endpoint — no API key required.
// Rate limit: generous for personal use (~2000 req/hr).

async function fetchQuotes(tickers: string[]): Promise<QuoteMap> {
  if (tickers.length === 0) return {};

  const symbols = tickers.join(',');
  const url =
    `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols)}` +
    `&fields=regularMarketPrice,regularMarketChange,regularMarketChangePercent,` +
    `regularMarketPreviousClose,shortName,currency,marketState`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Accept': 'application/json',
    },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const json = await res.json();
  const results: any[] = json?.quoteResponse?.result ?? [];

  const map: QuoteMap = {};

  // Mark missing symbols as error
  tickers.forEach(t => { map[t.toUpperCase()] = 'error'; });

  results.forEach((r: any) => {
    const sym = (r.symbol as string).toUpperCase();
    map[sym] = {
      ticker:      sym,
      name:        r.shortName ?? sym,
      price:       r.regularMarketPrice ?? 0,
      change:      r.regularMarketChange ?? 0,
      changePct:   r.regularMarketChangePercent ?? 0,
      prevClose:   r.regularMarketPreviousClose ?? 0,
      currency:    r.currency ?? 'USD',
      marketState: r.marketState ?? 'CLOSED',
    };
  });

  return map;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtPrice(n: number, currency = 'USD'): string {
  const sym = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : currency + ' ';
  return sym + n.toFixed(2);
}

function fmtChange(n: number, pct: number): string {
  const sign = n >= 0 ? '+' : '';
  return `${sign}${n.toFixed(2)} (${sign}${pct.toFixed(2)}%)`;
}

function fmtTotal(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function marketStateLabel(state: string): { label: string; color: string } {
  switch (state) {
    case 'REGULAR': return { label: 'OPEN',       color: C.green };
    case 'PRE':     return { label: 'PRE-MARKET',  color: C.amber };
    case 'POST':    return { label: 'AFTER-HOURS', color: C.amber };
    default:        return { label: 'CLOSED',      color: C.grayLight };
  }
}

function pad(s: string, len: number): string {
  return s.length >= len ? s.slice(0, len) : s + ' '.repeat(len - s.length);
}

function rpad(s: string, len: number): string {
  return s.length >= len ? s.slice(-len) : ' '.repeat(len - s.length) + s;
}

const REFRESH_INTERVAL_MS = 60_000; // 1 minute

// ── Component ─────────────────────────────────────────────────────────────────

export default function StockTrackerScreen() {
  const [positions, setPositions]   = useState<Position[]>([]);
  const [quotes, setQuotes]         = useState<QuoteMap>({});
  const [loading, setLoading]       = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [showAdd, setShowAdd]       = useState(false);
  const [inputTicker, setInputTicker] = useState('');
  const [inputShares, setInputShares] = useState('');
  const [addError, setAddError]     = useState('');
  const [adding, setAdding]         = useState(false);
  const intervalRef                 = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load persisted positions on mount
  useEffect(() => {
    loadPositions().then(p => {
      setPositions(p);
    });
  }, []);

  // Fetch quotes whenever positions change
  const refresh = useCallback(async (pos: Position[]) => {
    if (pos.length === 0) { setQuotes({}); return; }
    setLoading(true);
    try {
      const map = await fetchQuotes(pos.map(p => p.ticker));
      setQuotes(map);
      setLastUpdated(new Date());
    } catch (err: any) {
      // Keep old quotes, show stale indicator
      console.warn('Quote fetch failed:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh on positions change
  useEffect(() => {
    refresh(positions);
  }, [positions]);

  // Auto-refresh timer
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setPositions(prev => { refresh(prev); return prev; });
    }, REFRESH_INTERVAL_MS);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [refresh]);

  // ── Add stock ──────────────────────────────────────────────────────────────

  const handleAdd = async () => {
    setAddError('');
    const ticker = inputTicker.trim().toUpperCase();
    const shares = parseFloat(inputShares.replace(',', '.'));

    if (!ticker)              { setAddError('enter a ticker symbol'); return; }
    if (isNaN(shares) || shares <= 0) { setAddError('enter a valid number of shares'); return; }
    if (positions.find(p => p.ticker === ticker)) {
      setAddError(`${ticker} is already tracked`); return;
    }

    setAdding(true);
    try {
      // Validate ticker by fetching it first
      const map = await fetchQuotes([ticker]);
      if (map[ticker] === 'error') {
        setAddError(`"${ticker}" not found — check the symbol`);
        setAdding(false);
        return;
      }
      const updated = [...positions, { ticker, shares }];
      await savePositions(updated);
      setPositions(updated);
      setQuotes(prev => ({ ...prev, ...map }));
      setLastUpdated(new Date());
      setInputTicker('');
      setInputShares('');
      setShowAdd(false);
    } catch {
      setAddError('network error — check connection');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = (ticker: string) => {
    Alert.alert('REMOVE', `Stop tracking ${ticker}?`, [
      { text: 'CANCEL', style: 'cancel' },
      {
        text: 'REMOVE',
        style: 'destructive',
        onPress: async () => {
          const updated = positions.filter(p => p.ticker !== ticker);
          await savePositions(updated);
          setPositions(updated);
          setQuotes(prev => {
            const next = { ...prev };
            delete next[ticker];
            return next;
          });
        },
      },
    ]);
  };

  // ── Portfolio totals ───────────────────────────────────────────────────────

  const { totalValue, totalDayGain } = positions.reduce(
    (acc, pos) => {
      const q = quotes[pos.ticker];
      if (!q || q === 'error') return acc;
      acc.totalValue   += q.price    * pos.shares;
      acc.totalDayGain += q.change   * pos.shares;
      return acc;
    },
    { totalValue: 0, totalDayGain: 0 }
  );

  const gainColor = totalDayGain >= 0 ? C.green : C.red;

  // Detect overall market state from any quote
  const anyQuote = Object.values(quotes).find(q => q !== 'error') as Quote | undefined;
  const mktState = anyQuote ? marketStateLabel(anyQuote.marketState) : null;

  // Last-updated string
  const updatedStr = lastUpdated
    ? `${lastUpdated.getHours().toString().padStart(2, '0')}:${lastUpdated.getMinutes().toString().padStart(2, '0')}:${lastUpdated.getSeconds().toString().padStart(2, '0')}`
    : '---';

  // ── Render ─────────────────────────────────────────────────────────────────

  const renderPosition = ({ item }: { item: Position }) => {
    const q = quotes[item.ticker];
    const isLoading = !q && loading;
    const isError   = q === 'error';
    const quote     = q && q !== 'error' ? q : null;

    const posValue   = quote ? quote.price * item.shares : null;
    const posDayGain = quote ? quote.change * item.shares : null;
    const isPos      = (quote?.change ?? 0) >= 0;
    const priceColor = isPos ? C.green : C.red;

    return (
      <TouchableOpacity
        style={s.row}
        onLongPress={() => handleRemove(item.ticker)}
        delayLongPress={500}
      >
        {/* Ticker + name */}
        <View style={s.rowLeft}>
          <Text style={s.rowTicker}>{item.ticker}</Text>
          <Text style={s.rowShares}>{item.shares} shares</Text>
          {quote && <Text style={s.rowName} numberOfLines={1}>{quote.name}</Text>}
        </View>

        {/* Price data */}
        <View style={s.rowRight}>
          {isLoading && <ActivityIndicator color={C.greenDim} size="small" />}
          {isError && <Text style={s.rowError}>[ERR]</Text>}
          {quote && (
            <>
              <Text style={[s.rowPrice, { color: priceColor }]}>
                {fmtPrice(quote.price, quote.currency)}
              </Text>
              <Text style={[s.rowChange, { color: priceColor }]}>
                {isPos ? '+' : ''}{quote.changePct.toFixed(2)}%
              </Text>
              {posValue !== null && (
                <Text style={s.rowValue}>{fmtTotal(posValue)}</Text>
              )}
              {posDayGain !== null && (
                <Text style={[s.rowDayGain, { color: priceColor }]}>
                  {posDayGain >= 0 ? '+' : ''}{fmtTotal(posDayGain)} today
                </Text>
              )}
            </>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>

        {/* ── Header ── */}
        <Text style={s.border}>╔══════════════════════════════╗</Text>
        <Text style={s.title}>║      ASCII  STOCKS  v1        ║</Text>
        <Text style={s.border}>╠══════════════════════════════╣</Text>

        {/* ── Portfolio summary ── */}
        {positions.length > 0 && (
          <View style={s.summary}>
            <View style={s.summaryRow}>
              <Text style={s.summaryLabel}>PORTFOLIO VALUE</Text>
              <Text style={s.summaryValue}>{fmtTotal(totalValue)}</Text>
            </View>
            <View style={s.summaryRow}>
              <Text style={s.summaryLabel}>DAY GAIN/LOSS</Text>
              <Text style={[s.summaryGain, { color: gainColor }]}>
                {totalDayGain >= 0 ? '+' : ''}{fmtTotal(totalDayGain)}
              </Text>
            </View>
            <View style={s.summaryRow}>
              <Text style={s.metaText}>
                {mktState && <Text style={{ color: mktState.color }}>[{mktState.label}]</Text>}
                {'  '}
                <Text style={{ color: C.grayLight }}>UPD: {updatedStr}</Text>
                {loading && <Text style={{ color: C.greenDim }}>  ...</Text>}
              </Text>
            </View>
          </View>
        )}

        {/* ── Column headers ── */}
        {positions.length > 0 && (
          <>
            <Text style={s.border}>╠══════════════════════════════╣</Text>
            <View style={s.colHeader}>
              <Text style={s.colLeft}>TICKER / NAME</Text>
              <Text style={s.colRight}>PRICE  |  CHG%  |  VALUE</Text>
            </View>
            <Text style={s.border}>╠══════════════════════════════╣</Text>
          </>
        )}

        {/* ── Positions list ── */}
        {positions.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyText}>{'> no stocks tracked_'}</Text>
            <Text style={s.emptyHint}>{'  press [+] to add a stock'}</Text>
          </View>
        ) : (
          <FlatList
            data={positions}
            keyExtractor={item => item.ticker}
            renderItem={renderPosition}
            style={s.list}
            ItemSeparatorComponent={() => (
              <Text style={s.sep}>{'╟' + '─'.repeat(30) + '╢'}</Text>
            )}
          />
        )}

        {/* ── Footer toolbar ── */}
        <Text style={s.border}>╠══════════════════════════════╣</Text>
        <View style={s.toolbar}>
          <TouchableOpacity onPress={() => refresh(positions)} disabled={loading}>
            <Text style={[s.toolBtn, loading && { color: C.gray }]}>
              {loading ? '[UPDATING...]' : '[REFRESH]'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setShowAdd(true); setAddError(''); }}>
            <Text style={[s.toolBtn, { color: C.amber }]}>[+] ADD STOCK</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.hint}>long-press a row to remove</Text>
        <Text style={s.border}>╚══════════════════════════════╝</Text>

        {/* ── Add stock modal ── */}
        <Modal visible={showAdd} transparent animationType="fade" onRequestClose={() => setShowAdd(false)}>
          <KeyboardAvoidingView
            style={s.overlay}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={s.modal}>
              <Text style={s.modalTitle}>╔═ ADD STOCK ════════════╗</Text>

              <Text style={s.modalLabel}>TICKER SYMBOL:</Text>
              <TextInput
                style={s.modalInput}
                value={inputTicker}
                onChangeText={t => { setInputTicker(t.toUpperCase()); setAddError(''); }}
                placeholder="e.g. AAPL, TSLA, MSFT"
                placeholderTextColor={C.greenDim}
                cursorColor={C.green}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="next"
              />

              <Text style={[s.modalLabel, { marginTop: 16 }]}>NUMBER OF SHARES:</Text>
              <TextInput
                style={s.modalInput}
                value={inputShares}
                onChangeText={t => { setInputShares(t); setAddError(''); }}
                placeholder="e.g. 10 or 2.5"
                placeholderTextColor={C.greenDim}
                cursorColor={C.green}
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={handleAdd}
              />

              {addError.length > 0 && (
                <Text style={s.addError}>ERR: {addError}</Text>
              )}

              <View style={s.modalBtns}>
                <TouchableOpacity
                  onPress={() => { setShowAdd(false); setInputTicker(''); setInputShares(''); setAddError(''); }}
                  style={s.modalBtnWrap}
                >
                  <Text style={[s.modalBtn, { color: C.red }]}>[CANCEL]</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleAdd}
                  disabled={adding}
                  style={s.modalBtnWrap}
                >
                  {adding
                    ? <ActivityIndicator color={C.green} />
                    : <Text style={[s.modalBtn, { color: C.green }]}>[ADD]</Text>
                  }
                </TouchableOpacity>
              </View>

              <Text style={s.modalNote}>
                {'uses Yahoo Finance — no account needed\n'}
                {'supports stocks, ETFs, crypto (BTC-USD)'}
              </Text>
            </View>
          </KeyboardAvoidingView>
        </Modal>

      </View>
    </SafeAreaView>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 8, paddingTop: 8 },

  border: { color: C.green, fontFamily: MONO, fontSize: 12, alignSelf: 'center' },
  title:  { color: C.green, fontFamily: MONO, fontSize: 12, alignSelf: 'center' },

  // Summary
  summary: { paddingHorizontal: 8, paddingVertical: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 },
  summaryLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  summaryValue: { color: C.amber, fontFamily: MONO, fontSize: 22 },
  summaryGain:  { fontFamily: MONO, fontSize: 16 },
  metaText:     { fontFamily: MONO, fontSize: 11 },

  // Column headers
  colHeader: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 4 },
  colLeft:  { color: C.greenDim, fontFamily: MONO, fontSize: 10 },
  colRight: { color: C.greenDim, fontFamily: MONO, fontSize: 10 },

  // List
  list: { flex: 1 },
  sep:  { color: C.greenDark, fontFamily: MONO, fontSize: 11, alignSelf: 'center' },

  // Row
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  rowLeft: { flex: 1, gap: 2 },
  rowTicker: { color: C.amber, fontFamily: MONO, fontSize: 18, fontWeight: 'bold' },
  rowShares: { color: C.greenDim, fontFamily: MONO, fontSize: 11 },
  rowName:   { color: C.gray, fontFamily: MONO, fontSize: 10, maxWidth: 160 },
  rowRight:  { alignItems: 'flex-end', gap: 2 },
  rowPrice:  { fontFamily: MONO, fontSize: 18 },
  rowChange: { fontFamily: MONO, fontSize: 13 },
  rowValue:  { color: C.green, fontFamily: MONO, fontSize: 14 },
  rowDayGain:{ fontFamily: MONO, fontSize: 11 },
  rowError:  { color: C.red, fontFamily: MONO, fontSize: 13 },

  // Empty state
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  emptyHint: { color: C.gray, fontFamily: MONO, fontSize: 13, marginTop: 8 },

  // Toolbar
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 12 },
  toolBtn:  { color: C.green, fontFamily: MONO, fontSize: 14 },
  hint:     { color: C.gray, fontFamily: MONO, fontSize: 9, textAlign: 'center', paddingBottom: 4 },

  // Modal
  overlay: { flex: 1, backgroundColor: '#000000BB', justifyContent: 'center', alignItems: 'center' },
  modal: {
    backgroundColor: C.bgModal,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    width: 320,
  },
  modalTitle: { color: C.green, fontFamily: MONO, fontSize: 12, marginBottom: 20, textAlign: 'center' },
  modalLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 12, marginBottom: 6 },
  modalInput: {
    color: C.green,
    fontFamily: MONO,
    fontSize: 18,
    borderBottomWidth: 1,
    borderBottomColor: C.green,
    paddingVertical: 4,
  },
  addError: { color: C.red, fontFamily: MONO, fontSize: 11, marginTop: 12 },
  modalBtns: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 24 },
  modalBtnWrap: { paddingHorizontal: 8, paddingVertical: 4, minWidth: 80, alignItems: 'center' },
  modalBtn: { fontFamily: MONO, fontSize: 17 },
  modalNote: { color: C.gray, fontFamily: MONO, fontSize: 9, textAlign: 'center', marginTop: 20, lineHeight: 14 },
});
