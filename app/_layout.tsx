import { useEffect, useState } from 'react';
import { Slot, useRouter } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { initDatabase, getGroup } from '../src/data/database';
import { ThemeProvider, useTheme } from '../src/theme';

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    initDatabase()
      .then(async () => {
        const group = await getGroup();
        if (!group) router.replace('/onboarding');
        else router.replace('/(tabs)');
        setReady(true);
      })
      .catch(() => setReady(true));
  }, [router]);

  if (!ready) {
    return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F8FC' }}><ActivityIndicator color="#5146E5" /></View>;
  }

  return <ThemeProvider><ThemedRoot /></ThemeProvider>;
}

function ThemedRoot() {
  const { colors } = useTheme();
  return <><StatusBar style={colors.statusBar} /><Slot /></>;
}
