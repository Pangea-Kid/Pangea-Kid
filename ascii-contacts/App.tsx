import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Platform } from 'react-native';
import ContactListScreen from './src/screens/ContactListScreen';
import ContactDetailScreen from './src/screens/ContactDetailScreen';

export type RootStackParams = {
  ContactList: undefined;
  ContactDetail: { contactId: string };
};

const Stack = createNativeStackNavigator<RootStackParams>();
const MONO  = Platform.OS === 'android' ? 'monospace' : 'Courier New';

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
          <Stack.Screen name="ContactList"   component={ContactListScreen}   options={{ title: '>> ASCII CONTACTS' }} />
          <Stack.Screen name="ContactDetail" component={ContactDetailScreen} options={{ title: '>> CONTACT' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
