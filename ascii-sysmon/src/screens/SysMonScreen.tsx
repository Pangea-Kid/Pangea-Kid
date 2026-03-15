import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import * as Battery from 'expo-battery';
import * as Device  from 'expo-device';
import * as Network from 'expo-network';
import * as FileSystem from 'expo-file-system';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', greenDark: '#003311',
  amber: '#FFB000', red: '#FF3333', blue: '#4499FF', gray: '#444444',
};

function bar(pct: number, len = 20, color = C.green): string {
  const filled = Math.round(pct * len);
  return '[' + '█'.repeat(filled) + '░'.repeat(len - filled) + ']';
}

function fmtBytes(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '???';
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)}GB`;
}

interface SysData {
  batteryLevel:  number;
  batteryState:  string;
  networkType:   string;
  networkIp:     string;
  isConnected:   boolean;
  storageFree:   number | null;
  storageTotal:  number | null;
}

const BATTERY_STATE: Record<number, string> = {
  [Battery.BatteryState.CHARGING]:    'CHARGING',
  [Battery.BatteryState.FULL]:        'FULL',
  [Battery.BatteryState.UNPLUGGED]:   'DISCHARGING',
  [Battery.BatteryState.UNKNOWN]:     'UNKNOWN',
};

const NETWORK_TYPE: Record<string, string> = {
  NONE:     'NONE',
  WIFI:     'WIFI',
  CELLULAR: 'CELLULAR',
  UNKNOWN:  'UNKNOWN',
};

export default function SysMonScreen() {
  const [data, setData]     = useState<SysData | null>(null);
  const [tick, setTick]     = useState(0);
  const [loading, setLoading] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const [battLevel, battState, netState] = await Promise.all([
        Battery.getBatteryLevelAsync(),
        Battery.getBatteryStateAsync(),
        Network.getNetworkStateAsync(),
      ]);

      let ip = '---';
      try { ip = await Network.getIpAddressAsync(); } catch {}

      let storageFree: number | null = null;
      let storageTotal: number | null = null;
      try {
        const fsInfo = await FileSystem.getFreeDiskStorageAsync();
        const fsTotal = await FileSystem.getTotalDiskCapacityAsync();
        storageFree  = fsInfo;
        storageTotal = fsTotal;
      } catch {}

      setData({
        batteryLevel:  battLevel,
        batteryState:  BATTERY_STATE[battState] ?? 'UNKNOWN',
        networkType:   NETWORK_TYPE[netState.type ?? 'UNKNOWN'] ?? 'UNKNOWN',
        networkIp:     ip,
        isConnected:   netState.isConnected ?? false,
        storageFree,
        storageTotal,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, [tick]);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 5000);
    return () => clearInterval(id);
  }, []);

  const now = new Date();
  const timestamp = `${now.getHours().toString().padStart(2,'0')}:${now.getMinutes().toString().padStart(2,'0')}:${now.getSeconds().toString().padStart(2,'0')}`;

  const storageUsedPct = data?.storageFree != null && data?.storageTotal != null
    ? (data.storageTotal - data.storageFree) / data.storageTotal
    : 0;
  const battColor = data
    ? (data.batteryLevel > 0.5 ? C.green : data.batteryLevel > 0.2 ? C.amber : C.red)
    : C.green;

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView style={s.scroll} contentContainerStyle={s.container}>
        {/* Header */}
        <Text style={s.border}>╔══════════════════════════╗</Text>
        <Text style={s.title}>║    ASCII  SYSMON  v1      ║</Text>
        <Text style={s.border}>╠══════════════════════════╣</Text>

        {/* Device */}
        <Text style={s.section}>── DEVICE ────────────────</Text>
        <Row label="MODEL"    val={Device.modelName   ?? '???'} />
        <Row label="BRAND"    val={Device.brand        ?? '???'} />
        <Row label="OS"       val={`Android ${Device.osVersion ?? '?'}`} />
        <Row label="SDK"      val={Device.platformApiLevel?.toString() ?? '???'} />
        <Row label="ARCH"     val={Device.supportedCpuArchitectures?.join(', ') ?? '???'} />

        {/* Battery */}
        <Text style={s.section}>── BATTERY ───────────────</Text>
        {data ? (
          <>
            <Row label="LEVEL"  val={`${Math.round((data.batteryLevel ?? 0) * 100)}%`} valColor={battColor} />
            <View style={s.barRow}>
              <Text style={s.barLabel}>       </Text>
              <Text style={[s.barText, { color: battColor }]}>{bar(data.batteryLevel ?? 0)}</Text>
            </View>
            <Row label="STATE"  val={data.batteryState} valColor={data.batteryState === 'CHARGING' ? C.amber : C.green} />
          </>
        ) : <Text style={s.loading}>reading...</Text>}

        {/* Storage */}
        <Text style={s.section}>── STORAGE ───────────────</Text>
        {data?.storageTotal != null ? (
          <>
            <Row label="TOTAL"  val={fmtBytes(data.storageTotal)} />
            <Row label="FREE"   val={fmtBytes(data.storageFree)} valColor={storageUsedPct > 0.9 ? C.red : C.green} />
            <Row label="USED"   val={`${Math.round(storageUsedPct * 100)}%`} />
            <View style={s.barRow}>
              <Text style={s.barLabel}>       </Text>
              <Text style={[s.barText, { color: storageUsedPct > 0.9 ? C.red : C.green }]}>
                {bar(storageUsedPct)}
              </Text>
            </View>
          </>
        ) : <Text style={s.loading}>reading...</Text>}

        {/* Network */}
        <Text style={s.section}>── NETWORK ───────────────</Text>
        {data ? (
          <>
            <Row label="STATUS" val={data.isConnected ? 'ONLINE' : 'OFFLINE'} valColor={data.isConnected ? C.green : C.red} />
            <Row label="TYPE"   val={data.networkType} />
            <Row label="IP"     val={data.networkIp} />
          </>
        ) : <Text style={s.loading}>reading...</Text>}

        {/* Footer */}
        <Text style={s.section}>── META ──────────────────</Text>
        <Row label="UPDATED" val={timestamp} />
        <Row label="REFRESH" val="every 5s" />

        <Text style={s.border}>╠══════════════════════════╣</Text>
        <TouchableOpacity style={s.refreshBtn} onPress={() => setTick(t => t + 1)}>
          <Text style={s.refreshText}>{loading ? '[ READING... ]' : '[ REFRESH NOW ]'}</Text>
        </TouchableOpacity>
        <Text style={s.border}>╚══════════════════════════╝</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, val, valColor }: { label: string; val: string; valColor?: string }) {
  const padded = label.padEnd(8);
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{padded}: </Text>
      <Text style={[s.rowVal, valColor ? { color: valColor } : {}]}>{val}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  scroll: { flex: 1 },
  container: { paddingHorizontal: 12, paddingTop: 24, paddingBottom: 24, alignItems: 'center' },
  border: { color: C.green, fontFamily: MONO, fontSize: 13 },
  title:  { color: C.green, fontFamily: MONO, fontSize: 13 },
  section: { color: C.greenDim, fontFamily: MONO, fontSize: 11, alignSelf: 'stretch', marginTop: 14, marginBottom: 4 },
  row: { flexDirection: 'row', alignSelf: 'stretch', paddingVertical: 3 },
  rowLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 13, width: 90 },
  rowVal:   { color: C.green, fontFamily: MONO, fontSize: 13, flex: 1 },
  barRow:   { flexDirection: 'row', alignSelf: 'stretch', paddingVertical: 2 },
  barLabel: { width: 90 },
  barText:  { fontFamily: MONO, fontSize: 12 },
  loading:  { color: C.greenDim, fontFamily: MONO, fontSize: 12, alignSelf: 'stretch', paddingVertical: 4 },
  refreshBtn: { paddingVertical: 14 },
  refreshText: { color: C.amber, fontFamily: MONO, fontSize: 16 },
});
