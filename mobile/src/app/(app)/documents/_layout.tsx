import { Stack } from 'expo-router';
import { colors } from '@/theme/colors';

export default function DocumentsLayout() {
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
      <Stack.Screen name="index" options={{ title: 'My Documents' }} />
      <Stack.Screen name="upload" options={{ title: 'Upload Document' }} />
      <Stack.Screen name="[id]" options={{ title: 'Document Details' }} />
      <Stack.Screen name="verification" options={{ title: 'Verification Status' }} />
    </Stack>
  );
}
