import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Platform } from 'react-native';
import FileExplorerScreen from './src/screens/FileExplorerScreen';
import FileViewerScreen from './src/screens/FileViewerScreen';

export type RootStackParams = {
  Explorer: { path?: string; title?: string };
  FileViewer: { path: string; name: string };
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
            headerTitleStyle: { fontFamily: MONO, fontSize: 13 },
            contentStyle: { backgroundColor: '#0C0C0C' },
          }}
        >
          <Stack.Screen name="Explorer"   component={FileExplorerScreen} options={{ title: '>> ASCII FILES' }} />
          <Stack.Screen name="FileViewer" component={FileViewerScreen}   options={({ route }) => ({ title: '>> ' + route.params.name })} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
