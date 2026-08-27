import { Stack } from 'expo-router';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';

export default function KycLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          ...typography.h3,
        },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen 
        name="documents" 
        options={{ 
          title: 'KYC Verification',
          headerBackTitle: 'Back'
        }} 
      />
    </Stack>
  );
}
