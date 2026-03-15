import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, Platform,
  ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { RootStackParams } from '../../App';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';
const C = { bg: '#0C0C0C', green: '#00FF41', greenDim: '#009922', amber: '#FFB000', red: '#FF3333', gray: '#444444' };

type Route = RouteProp<RootStackParams, 'FileViewer'>;

const TEXT_EXTS = ['txt','md','log','json','xml','csv','yaml','yml','js','ts','html','css','sh','py','java','kt','c','cpp','h'];

export default function FileViewerScreen() {
  const route = useRoute<Route>();
  const { path, name } = route.params;
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  const isText = TEXT_EXTS.includes(ext);

  const [content, setContent]   = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<any>(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(path, { size: true });
        setFileInfo(info);
        if (isText && info.exists && !info.isDirectory) {
          const text = await FileSystem.readAsStringAsync(path);
          setContent(text);
        }
      } catch (err: any) {
        setContent('ERROR: ' + err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [path]);

  const share = async () => {
    const available = await Sharing.isAvailableAsync();
    if (available) await Sharing.shareAsync(path);
    else Alert.alert('ERROR', 'Sharing not available on this device.');
  };

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <Text style={s.border}>{'─'.repeat(42)}</Text>
        <View style={s.infoRow}>
          <Text style={s.infoLabel}>FILE: </Text>
          <Text style={s.infoVal} numberOfLines={1}>{name}</Text>
        </View>
        {fileInfo && (
          <View style={s.infoRow}>
            <Text style={s.infoLabel}>SIZE: </Text>
            <Text style={s.infoVal}>{fileInfo.size ? `${fileInfo.size} bytes` : 'unknown'}</Text>
          </View>
        )}
        <Text style={s.border}>{'─'.repeat(42)}</Text>

        {loading ? (
          <Text style={s.loading}>reading...</Text>
        ) : isText && content !== null ? (
          <ScrollView style={s.scroll} horizontal showsHorizontalScrollIndicator>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={s.code}>{content}</Text>
            </ScrollView>
          </ScrollView>
        ) : (
          <View style={s.noPreview}>
            <Text style={s.noPreviewText}>{'[no preview available]'}</Text>
            <Text style={s.noPreviewSub}>binary or unsupported format</Text>
          </View>
        )}

        <Text style={s.border}>{'─'.repeat(42)}</Text>
        <TouchableOpacity style={s.shareBtn} onPress={share}>
          <Text style={s.shareBtnText}>[SHARE / OPEN WITH...]</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 12, paddingTop: 8 },
  border: { color: '#003311', fontFamily: MONO, fontSize: 11 },
  infoRow: { flexDirection: 'row', paddingVertical: 3 },
  infoLabel: { color: C.greenDim, fontFamily: MONO, fontSize: 12 },
  infoVal: { color: C.green, fontFamily: MONO, fontSize: 12, flex: 1 },
  loading: { color: C.greenDim, fontFamily: MONO, fontSize: 13, padding: 16 },
  scroll: { flex: 1 },
  code: { color: C.green, fontFamily: MONO, fontSize: 12, lineHeight: 18 },
  noPreview: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  noPreviewText: { color: C.greenDim, fontFamily: MONO, fontSize: 16 },
  noPreviewSub: { color: C.gray, fontFamily: MONO, fontSize: 12, marginTop: 8 },
  shareBtn: { paddingVertical: 14, alignItems: 'center' },
  shareBtnText: { color: C.amber, fontFamily: MONO, fontSize: 15 },
});
