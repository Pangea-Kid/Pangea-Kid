import { StatusBar } from 'expo-status-bar';
import CalculatorScreen from './src/screens/CalculatorScreen';

export default function App() {
  return (
    <>
      <StatusBar style="light" backgroundColor="#0C0C0C" />
      <CalculatorScreen />
    </>
  );
}
