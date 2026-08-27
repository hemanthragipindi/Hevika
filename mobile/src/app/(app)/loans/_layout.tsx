import { Stack } from 'expo-router';
import { colors } from '@/theme/colors';

export default function LoansLayout() {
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
      <Stack.Screen name="index" options={{ title: 'Loans' }} />
      <Stack.Screen name="eligibility" options={{ title: 'Check Eligibility' }} />
      <Stack.Screen name="application" options={{ title: 'Apply for Loan' }} />
      <Stack.Screen name="application-details" options={{ title: 'Application Status' }} />
      <Stack.Screen name="matches" options={{ title: 'Lender Matches' }} />
      <Stack.Screen name="offers" options={{ title: 'Loan Offers' }} />
      <Stack.Screen name="offer/[id]" options={{ title: 'Offer Details' }} />
      <Stack.Screen name="offer/accepted" options={{ headerShown: false }} />
      <Stack.Screen name="disbursement" options={{ title: 'Disbursement Status' }} />
      <Stack.Screen name="my-loans" options={{ title: 'My Loans' }} />
      <Stack.Screen name="repayment" options={{ title: 'Repayment Schedule' }} />
    </Stack>
  );
}
