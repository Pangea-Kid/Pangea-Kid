import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SysMonScreen from './src/screens/SysMonScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#0C0C0C" />
      <SysMonScreen />
    </SafeAreaProvider>
  );
}
