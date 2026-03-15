import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import StockTrackerScreen from './src/screens/StockTrackerScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#0C0C0C" />
      <StockTrackerScreen />
    </SafeAreaProvider>
  );
}
