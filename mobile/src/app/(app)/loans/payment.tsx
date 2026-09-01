import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import RazorpayCheckout from 'react-native-razorpay';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMyLoanAccounts, useRepaymentSchedule } from '@/hooks/useServicing';
import { useRecordPayment, useCreateEmiOrder } from '@/hooks/usePayments';
import { useAuthStore } from '@/store/authStore';

// In a real app, do not hardcode the key in the client without env variables
const RAZORPAY_KEY_ID = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_replace_me';

export default function PaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const accountId = params.accountId as string;

  const { data: accounts, isLoading: accountsLoading } = useMyLoanAccounts();
  const { data: schedule, isLoading: scheduleLoading } = useRepaymentSchedule(accountId);
  const { user } = useAuthStore();
  
  const account = accounts?.find(a => a.id === accountId);
  const nextInstallment = schedule?.find(s => s.status !== 'PAID');

  const { mutateAsync: createEmiOrder, isPending: creatingOrder } = useCreateEmiOrder();
  const { mutateAsync: recordPayment, isPending: recordingPayment } = useRecordPayment();

  const [amountStr, setAmountStr] = useState('');
  
  useEffect(() => {
    if (!amountStr && account && schedule) {
      if (nextInstallment) {
        setAmountStr(String(nextInstallment.total_due - nextInstallment.amount_paid));
      } else if (account.total_amount_due > 0) {
        setAmountStr(String(account.total_amount_due));
      }
    }
  }, [account, schedule, nextInstallment, amountStr]);

  const formatCurrency = (val: number) => `₹${Math.round(Number(val)).toLocaleString()}`;

  const handlePay = async () => {
    const numAmount = Number(amountStr);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }
    
    try {
      // 1. Create order on backend
      const order = await createEmiOrder({
        loan_account_id: accountId,
        amount: numAmount,
      });

      // 2. Open Razorpay Checkout
      var options = {
        description: `Loan Repayment for ${account?.account_number}`,
        image: 'https://i.imgur.com/3g7nmJC.png',
        currency: order.currency,
        key: RAZORPAY_KEY_ID,
        amount: String(Math.round(order.amount * 100)), // amount in smallest currency unit
        name: 'Hevika',
        order_id: order.provider_order_id,
        prefill: {
          email: user?.email || '',
          contact: user?.phone_number || '',
          name: user?.full_name || ''
        },
        theme: { color: colors.primary }
      };

      RazorpayCheckout.open(options).then(async (data: any) => {
        // 3. Success: Send razorpay details to backend to verify/record
        try {
          await recordPayment({
            accountId,
            data: {
              amount: numAmount,
              transaction_reference: data.razorpay_payment_id,
              payment_method: 'RAZORPAY',
            }
          });
          
          Alert.alert('Payment Successful', 'Your payment has been successfully recorded.', [
            { text: 'OK', onPress: () => router.back() }
          ]);
        } catch (verifyError: any) {
          Alert.alert('Payment Verification Failed', 'Payment was successful but we could not verify it immediately. It will be updated soon.');
          router.back();
        }
      }).catch((error: any) => {
        // Handle checkout cancellation/error
        Alert.alert('Payment Failed', error.description || 'Payment was cancelled or failed.');
      });

    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not initiate payment.');
    }
  };

  if (accountsLoading || scheduleLoading || !account) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const isPending = creatingOrder || recordingPayment;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>Make a Payment</Text>
          <Text style={styles.subtitle}>
            Enter the amount you wish to pay towards account {account.account_number}.
          </Text>

          <Card style={styles.card}>
            <View style={styles.inputContainer}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.input}
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
              />
            </View>
            
            <View style={styles.suggestions}>
              {nextInstallment && (
                <View style={styles.suggestionRow}>
                  <Text style={styles.suggestionLabel}>
                    Next EMI (Due {new Date(nextInstallment.due_date).toLocaleDateString()})
                  </Text>
                  <Text style={styles.suggestionValue}>
                    {formatCurrency(nextInstallment.total_due - nextInstallment.amount_paid)}
                  </Text>
                </View>
              )}
              {account.total_amount_due > 0 && (
                <View style={[styles.suggestionRow, nextInstallment && styles.suggestionRowMargin]}>
                  <Text style={styles.suggestionLabel}>Total Amount Due</Text>
                  <Text style={styles.suggestionValue}>{formatCurrency(account.total_amount_due)}</Text>
                </View>
              )}
            </View>
          </Card>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.infoText}>
              Payments are securely processed via Razorpay.
            </Text>
          </View>

          <Button
            title={isPending ? 'Processing...' : 'Pay with Razorpay'}
            onPress={handlePay}
            disabled={isPending}
            style={styles.primaryBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  
  title: { ...typography.h2, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
  
  card: { padding: spacing.lg, marginBottom: spacing.lg },
  
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    borderBottomWidth: 1, borderBottomColor: colors.border,
    paddingBottom: spacing.sm, marginBottom: spacing.md,
  },
  currencySymbol: { ...typography.h2, color: colors.textSecondary, marginRight: spacing.xs },
  input: { ...typography.h1, color: colors.textPrimary, flex: 1, padding: 0 },
  
  suggestions: { marginTop: spacing.sm },
  suggestionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  suggestionRowMargin: { marginTop: spacing.sm },
  suggestionLabel: { ...typography.labelSmall, color: colors.textSecondary },
  suggestionValue: { ...typography.labelSmall, color: colors.textPrimary, fontWeight: '600' },
  
  infoBox: {
    flexDirection: 'row', backgroundColor: colors.surface,
    padding: spacing.md, borderRadius: spacing.sm,
    marginBottom: spacing.xl, gap: spacing.sm, alignItems: 'flex-start'
  },
  infoText: { ...typography.labelSmall, color: colors.textSecondary, flex: 1, lineHeight: 18 },
  
  primaryBtn: { marginBottom: spacing.sm },
});
