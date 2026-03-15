import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, Platform } from 'react-native';
import ClockScreen from '../screens/ClockScreen';
import TimerScreen from '../screens/TimerScreen';
import StopwatchScreen from '../screens/StopwatchScreen';
import AlarmsScreen from '../screens/AlarmsScreen';

const Tab = createBottomTabNavigator();

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier New';

const TAB_ICONS: Record<string, string> = {
  Clock:     '[CLK]',
  Timer:     '[TMR]',
  Stopwatch: '[STP]',
  Alarms:    '[ALM]',
};

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0C0C0C',
          borderTopColor: '#00FF41',
          borderTopWidth: 1,
          height: 56,
        },
        tabBarLabel: ({ color }) => (
          <Text style={{ color, fontFamily: MONO, fontSize: 10 }}>
            {TAB_ICONS[route.name]}
          </Text>
        ),
        tabBarActiveTintColor: '#00FF41',
        tabBarInactiveTintColor: '#335533',
        tabBarShowIcon: false,
      })}
    >
      <Tab.Screen name="Clock"     component={ClockScreen} />
      <Tab.Screen name="Timer"     component={TimerScreen} />
      <Tab.Screen name="Stopwatch" component={StopwatchScreen} />
      <Tab.Screen name="Alarms"    component={AlarmsScreen} />
    </Tab.Navigator>
  );
}
