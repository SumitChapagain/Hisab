import { Tabs } from 'expo-router';
import { House, ReceiptText, Plus, Scale, Settings } from 'lucide-react-native';
import { useTheme } from '../../src/theme';

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.secondary, tabBarStyle: { height: 68, paddingTop: 8, paddingBottom: 8, backgroundColor: colors.tab, borderTopColor: colors.border } }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
      <Tabs.Screen name="expenses" options={{ title: 'Expenses', tabBarIcon: ({ color, size }) => <ReceiptText color={color} size={size} /> }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarLabel: () => null, tabBarIcon: () => <Plus color={colors.brand} size={24} />, tabBarItemStyle: { backgroundColor: colors.accent, borderRadius: 20, marginHorizontal: 8 } }} />
      <Tabs.Screen name="settlement" options={{ title: 'Settlement', tabBarIcon: ({ color, size }) => <Scale color={color} size={size} /> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
