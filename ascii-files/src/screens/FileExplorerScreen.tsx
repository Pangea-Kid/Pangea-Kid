import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  FlatList, Alert, Platform,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = {
  bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922',
  greenDark: '#003311', amber: '#FFB000', red: '#FF3333', gray: '#444444',
  blue: '#4499FF',
};

type Nav   = NativeStackNavigationProp<RootStackParams, 'Explorer'>;
type Route = RouteProp<RootStackParams, 'Explorer'>;

interface FileEntry {
  name: string;
  uri: string;
  isDir: boolean;
  size?: number;
  modTime?: number;
}

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}K`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}M`;
}

function getIcon(name: string, isDir: boolean): string {
  if (isDir) return '[DIR]';
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['txt','md','log','json','xml','csv'].includes(ext)) return '[TXT]';
  if (['jpg','jpeg','png','gif','webp','bmp'].includes(ext)) return '[IMG]';
  if (['mp3','wav','ogg','m4a','aac'].includes(ext)) return '[AUD]';
  if (['mp4','avi','mkv','mov'].includes(ext)) return '[VID]';
  if (['pdf'].includes(ext)) return '[PDF]';
  if (['apk'].includes(ext)) return '[APK]';
  if (['zip','tar','gz','rar'].includes(ext)) return '[ZIP]';
  return '[FIL]';
}

export default function FileExplorerScreen() {
  const nav    = useNavigation<Nav>();
  const route  = useRoute<Route>();
  const rootPath = FileSystem.documentDirectory ?? '/';
  const path   = route.params?.path ?? rootPath;
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(useCallback(() => {
    loadDir(path);
  }, [path]));

  const loadDir = async (dirPath: string) => {
    setLoading(true);
    try {
      const items = await FileSystem.readDirectoryAsync(dirPath);
      const detailed: FileEntry[] = await Promise.all(
        items.map(async name => {
          const uri = dirPath.endsWith('/') ? dirPath + name : `${dirPath}/${name}`;
          try {
            const info = await FileSystem.getInfoAsync(uri, { size: true });
            return {
              name,
              uri,
              isDir: info.isDirectory ?? false,
              size: info.exists && !info.isDirectory ? (info as any).size : undefined,
              modTime: info.exists ? (info as any).modificationTime : undefined,
            };
          } catch {
            return { name, uri, isDir: false };
          }
        })
      );
      detailed.sort((a, b) => {
        if (a.isDir !== b.isDir) return a.isDir ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      setEntries(detailed);
    } catch (err: any) {
      Alert.alert('ERROR', 'Cannot read directory:\n' + err.message);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const openEntry = (entry: FileEntry) => {
    if (entry.isDir) {
      nav.push('Explorer', { path: entry.uri, title: entry.name });
    } else {
      nav.navigate('FileViewer', { path: entry.uri, name: entry.name });
    }
  };

  const longPressEntry = (entry: FileEntry) => {
    const opts: { text: string; onPress?: () => void; style?: 'cancel' | 'destructive' }[] = [
      { text: 'SHARE', onPress: () => Sharing.isAvailableAsync().then(ok => ok && Sharing.shareAsync(entry.uri)) },
      {
        text: 'DELETE', style: 'destructive',
        onPress: () => Alert.alert('DELETE', `Delete "${entry.name}"?`, [
          { text: 'CANCEL', style: 'cancel' },
          {
            text: 'DELETE', style: 'destructive',
            onPress: async () => {
              await FileSystem.deleteAsync(entry.uri, { idempotent: true });
              loadDir(path);
            }
          },
        ])
      },
      { text: 'CANCEL', style: 'cancel' },
    ];
    Alert.alert(entry.name, undefined, opts);
  };

  const importFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: false });
      if (result.canceled) return;
      const asset = result.assets[0];
      const dest = (path.endsWith('/') ? path : path + '/') + asset.name;
      await FileSystem.copyAsync({ from: asset.uri, to: dest });
      loadDir(path);
    } catch (err: any) {
      Alert.alert('ERROR', err.message);
    }
  };

  const renderItem = ({ item }: { item: FileEntry }) => (
    <TouchableOpacity
      style={s.row}
      onPress={() => openEntry(item)}
      onLongPress={() => longPressEntry(item)}
    >
      <Text style={[s.icon, { color: item.isDir ? C.amber : C.blue }]}>{getIcon(item.name, item.isDir)}</Text>
      <Text style={[s.name, { color: item.isDir ? C.amber : C.green }]} numberOfLines={1}>{item.name}</Text>
      {item.size !== undefined && <Text style={s.size}>{fmtSize(item.size)}</Text>}
    </TouchableOpacity>
  );

  const isRoot = path === rootPath;

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        {/* Path breadcrumb */}
        <Text style={s.pathText} numberOfLines={2}>{'>  ' + path.replace(rootPath, '~/')}</Text>
        <Text style={s.divider}>{'─'.repeat(42)}</Text>

        {loading && <Text style={s.loading}>loading...</Text>}

        <FlatList
          data={entries}
          keyExtractor={item => item.uri}
          renderItem={renderItem}
          style={s.list}
          ItemSeparatorComponent={() => <Text style={s.sep}>{'·'.repeat(42)}</Text>}
          ListEmptyComponent={!loading ? <Text style={s.empty}>[empty directory]</Text> : null}
        />

        <Text style={s.divider}>{'─'.repeat(42)}</Text>
        <View style={s.toolbar}>
          <Text style={s.count}>{entries.length} items</Text>
          <TouchableOpacity onPress={importFile} style={s.toolBtn}>
            <Text style={s.toolBtnText}>[IMPORT]</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => loadDir(path)} style={s.toolBtn}>
            <Text style={s.toolBtnText}>[REFRESH]</Text>
          </TouchableOpacity>
        </View>
        <Text style={s.hint}>long-press for options</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  pathText: { color: C.greenDim, fontFamily: MONO, fontSize: 11, paddingVertical: 6 },
  divider: { color: C.greenDark, fontFamily: MONO, fontSize: 11 },
  loading: { color: C.greenDim, fontFamily: MONO, fontSize: 13, padding: 16 },
  list: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10 },
  icon: { fontFamily: MONO, fontSize: 12, width: 40 },
  name: { flex: 1, fontFamily: MONO, fontSize: 14 },
  size: { color: C.gray, fontFamily: MONO, fontSize: 11 },
  sep:  { color: C.greenDark, fontFamily: MONO, fontSize: 9 },
  empty: { color: C.greenDim, fontFamily: MONO, fontSize: 14, padding: 24 },
  toolbar: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  count: { color: C.greenDim, fontFamily: MONO, fontSize: 11, flex: 1 },
  toolBtn: { paddingHorizontal: 4 },
  toolBtnText: { color: C.amber, fontFamily: MONO, fontSize: 13 },
  hint: { color: C.gray, fontFamily: MONO, fontSize: 9, paddingBottom: 6 },
});
