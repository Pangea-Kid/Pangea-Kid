import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import TaskListScreen from './src/screens/TaskListScreen';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#0C0C0C" />
      <TaskListScreen />
    </SafeAreaProvider>
  );
}
