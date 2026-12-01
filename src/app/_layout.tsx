import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#2563EB' },
        headerTintColor: '#FFF',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Vreme (Open-Meteo)' }} />
      <Stack.Screen name="details" options={{ title: 'Podrobnosti' }} />
    </Stack>
  );
}