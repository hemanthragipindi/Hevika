import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMyLoanAccounts, useRepaymentSchedule } from '@/hooks/useServicing';
import { useRecordPayment } from '@/hooks/usePayments';
import { usePaymentStore } from '@/store/paymentStore';
import { generateUUID } from '@/utils/uuid';

export default function PaymentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const accountId = params.accountId as string;

  const { data: accounts, isLoading: accountsLoading } = useMyLoanAccounts();
  const { data: schedule, isLoading: scheduleLoading } = useRepaymentSchedule(accountId);
  
  const account = accounts?.find(a => a.id === accountId);
  const nextInstallment = schedule?.find(s => s.status !== 'PAID');

  const { mutateAsync: recordPayment, isPending } = useRecordPayment();

  // Payment intent state
  const intent = usePaymentStore(s => s.getIntent(accountId));
  const setIntent = usePaymentStore(s => s.setIntent);
  const clearIntent = usePaymentStore(s => s.clearIntent);

  const [amountStr, setAmountStr] = useState('');
  
  // Set default amount once data loads
  useEffect(() => {
    if (!intent && !amountStr && account && schedule) {
      if (nextInstallment) {
        setAmountStr(String(nextInstallment.total_due - nextInstallment.amount_paid));
      } else if (account.total_amount_due > 0) {
        setAmountStr(String(account.total_amount_due));
      }
    }
  }, [account, schedule, nextInstallment, intent, amountStr]);

  const formatCurrency = (val: number) => `₹${Math.round(Number(val)).toLocaleString()}`;

  const handleCreateIntent = async () => {
    const numAmount = Number(amountStr);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }
    
    // Create new persistent payment intent
    const newIntent = {
      accountId,
      amount: numAmount,
      transactionReference: generateUUID(),
      createdAt: new Date().toISOString(),
    };
    await setIntent(accountId, newIntent);
  };

  const handlePay = async () => {
    if (!intent) return;
    
    try {
      await recordPayment({
        accountId,
        data: {
          amount: intent.amount,
          transaction_reference: intent.transactionReference,
        }
      });
      
      // On definite success, clear intent and go back
      await clearIntent(accountId);
      Alert.alert('Payment Successful', 'Your payment has been recorded.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
      
    } catch (error) {
      // Keep intent around for safe retry. User sees failure/unknown state.
      Alert.alert(
        'Payment Status Unknown',
        'We could not confirm your payment. It may still have been processed. You can safely retry.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleCancelIntent = async () => {
    Alert.alert(
      'Cancel Payment?',
      'Are you sure you want to cancel this payment? If you want to change the amount, you must start a new payment.',
      [
        { text: 'No', style: 'cancel' },
        { text: 'Yes, Cancel', style: 'destructive', onPress: () => clearIntent(accountId) }
      ]
    );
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

  // Active Intent State (Review / Retry)
  if (intent) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.iconCircleInfo}>
            <Ionicons name="receipt-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.title}>Confirm Payment</Text>
          <Text style={styles.subtitle}>
            You have a pending payment intent for this account.
          </Text>

          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Account Number</Text>
              <Text style={styles.rowValue}>{account.account_number}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Payment Amount</Text>
              <Text style={styles.amountValue}>{formatCurrency(intent.amount)}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Reference</Text>
              <Text style={[styles.rowValue, styles.monospace]}>
                {intent.transactionReference.split('-')[0]}...
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Method</Text>
              <Text style={styles.rowValue}>Bank Transfer</Text>
            </View>
          </Card>

          <View style={styles.actions}>
            <Button
              title={isPending ? 'Processing...' : 'Pay Now'}
              onPress={handlePay}
              disabled={isPending}
              style={styles.primaryBtn}
            />
            <Button
              title="Cancel & Change Amount"
              onPress={handleCancelIntent}
              variant="outline"
              disabled={isPending}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // New Payment Form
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
              Payments are automatically allocated to outstanding interest first, then principal.
            </Text>
          </View>

          <Button
            title="Review Payment"
            onPress={handleCreateIntent}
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
  
  iconCircleInfo: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(37,99,235,0.1)',
    alignItems: 'center', justifyContent: 'center', 
    alignSelf: 'center', marginBottom: spacing.md,
  },
  title: { ...typography.h2, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
  
  card: { padding: spacing.lg, marginBottom: spacing.lg },
  
  // Review Row Styles
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  amountValue: { ...typography.h3, color: colors.primary, flex: 1, textAlign: 'right' },
  monospace: { fontFamily: 'monospace', fontSize: 13 },
  divider: { height: 1, backgroundColor: colors.border },
  
  // Form Styles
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
  
  actions: { gap: spacing.md },
  primaryBtn: { marginBottom: spacing.sm },
});
