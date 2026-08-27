import { Stack } from 'expo-router';
import { colors } from '@/theme/colors';

export default function NotificationsLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Notifications' }} />
      <Stack.Screen name="[id]" options={{ title: 'Notification Details' }} />
    </Stack>
  );
}
