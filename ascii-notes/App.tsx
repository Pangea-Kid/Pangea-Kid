import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Platform } from 'react-native';
import NoteListScreen from './src/screens/NoteListScreen';
import NoteEditorScreen from './src/screens/NoteEditorScreen';

export type RootStackParams = {
  NoteList: undefined;
  NoteEditor: { id?: string; title?: string; body?: string };
};

const Stack = createNativeStackNavigator<RootStackParams>();
const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="light" backgroundColor="#0C0C0C" />
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: '#0C0C0C' },
            headerTintColor: '#00FF41',
            headerTitleStyle: { fontFamily: MONO, fontSize: 14 },
            headerBackTitleVisible: false,
            contentStyle: { backgroundColor: '#0C0C0C' },
          }}
        >
          <Stack.Screen name="NoteList"   component={NoteListScreen}   options={{ title: '>> ASCII NOTES' }} />
          <Stack.Screen name="NoteEditor" component={NoteEditorScreen} options={{ title: '>> EDITOR' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
