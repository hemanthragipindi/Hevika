import { Stack } from 'expo-router';
import { colors } from '@/theme/colors';

export default function PaymentsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontWeight: '600',
        },
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Payment Processing', headerShown: false }} />
      <Stack.Screen name="success" options={{ title: 'Payment Success', headerShown: false }} />
      <Stack.Screen name="failed" options={{ title: 'Payment Failed', headerShown: false }} />
      <Stack.Screen name="[id]" options={{ title: 'Payment Details' }} />
    </Stack>
  );
}
