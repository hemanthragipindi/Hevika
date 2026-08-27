import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, Modal, Pressable
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useOffers, useAcceptOffer, usePublicLenders } from '@/hooks/useLending';

export default function OfferDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const offerId   = params.offerId as string;
  const applicationId = params.applicationId as string;

  const [confirmVisible, setConfirmVisible] = useState(false);

  // Fetch all offers for this application and find the specific one
  // (polling not needed — user reached this screen because offer was PENDING)
  const { data: offers, isLoading } = useOffers(applicationId, false);
  const offer = offers?.find(o => o.id === offerId);

  const { data: publicLenders } = usePublicLenders();
  const lenderName = publicLenders?.find(l => l.id === offer?.lender_id)?.name ?? 'Lending Partner';

  const acceptMutation = useAcceptOffer();

  const handleAccept = async () => {
    setConfirmVisible(false);
    try {
      await acceptMutation.mutateAsync(offerId);
      Alert.alert(
        'Offer Accepted! 🎉',
        'Your loan offer has been accepted. Disbursement will be processed shortly.',
        [{ text: 'Done', onPress: () => router.push('/(app)') }]
      );
    } catch (err: any) {
      // Offer may have expired between viewing and accepting — handle gracefully
      const msg = err?.message ?? 'Could not accept the offer.';
      if (msg.toLowerCase().includes('expired')) {
        Alert.alert('Offer Expired', 'This offer has expired. Please check for other available offers.', [
          { text: 'Go Back', onPress: () => router.back() }
        ]);
      } else {
        Alert.alert('Error', msg);
      }
    }
  };

  if (isLoading || !offer) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const isAccepted = offer.status === 'ACCEPTED';
  const isExpired  = offer.status === 'EXPIRED';
  const isPending  = offer.status === 'PENDING';

  const formatCurrency = (val?: number) =>
    val != null ? `₹${Math.round(Number(val)).toLocaleString()}` : '—';

  const formatRate = (val?: number) =>
    val != null ? `${Number(val).toFixed(2)}%` : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        {/* Status banner */}
        {isAccepted && (
          <View style={[styles.banner, styles.bannerSuccess]}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={[styles.bannerText, { color: colors.success }]}> Offer Accepted</Text>
          </View>
        )}
        {isExpired && (
          <View style={[styles.banner, styles.bannerError]}>
            <Ionicons name="time" size={18} color={colors.error} />
            <Text style={[styles.bannerText, { color: colors.error }]}> This offer has expired</Text>
          </View>
        )}

        <View style={styles.header}>
          <Text style={styles.lenderName}>{lenderName}</Text>
          <Text style={styles.amount}>{formatCurrency(offer.loan_amount)}</Text>
          <Text style={styles.emiLabel}>
            EMI {offer.emi ? formatCurrency(Number(offer.emi)) : '—'} / month
          </Text>
        </View>

        <Card style={styles.card}>
          {[
            ['Loan Amount',    formatCurrency(offer.loan_amount)],
            ['Tenure',         `${offer.tenure} months`],
            ['Interest Rate',  `${formatRate(offer.interest_rate)} (${offer.interest_rate_type})`],
            ['Processing Fee', formatCurrency(offer.processing_fee)],
            ['Other Charges',  formatCurrency(offer.other_charges)],
            ['EMI',            offer.emi ? formatCurrency(Number(offer.emi)) : 'Not provided'],
            ['Valid Until',    offer.valid_until
              ? new Date(offer.valid_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              : '—'],
          ].map(([label, value], i, arr) => (
            <React.Fragment key={label}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>{label}</Text>
                <Text style={styles.rowValue}>{value}</Text>
              </View>
              {i < arr.length - 1 && <View style={styles.divider} />}
            </React.Fragment>
          ))}
        </Card>

        {isPending && (
          <Text style={styles.disclaimer}>
            By accepting this offer, you agree to the loan terms presented above. This action cannot be undone.
          </Text>
        )}

      </ScrollView>

      {isPending && (
        <View style={styles.footer}>
          <Button
            title={acceptMutation.isPending ? 'Processing...' : 'Accept Offer'}
            onPress={() => setConfirmVisible(true)}
            disabled={acceptMutation.isPending}
          />
        </View>
      )}

      {/* Confirmation modal */}
      <Modal visible={confirmVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <Card style={styles.modal}>
            <Text style={styles.modalTitle}>Confirm Acceptance</Text>
            <Text style={styles.modalBody}>
              You are accepting a loan offer from {lenderName}:
            </Text>

            <View style={styles.modalSummary}>
              <Text style={styles.modalDetail}>Amount: {formatCurrency(offer.loan_amount)}</Text>
              <Text style={styles.modalDetail}>Tenure: {offer.tenure} months</Text>
              <Text style={styles.modalDetail}>Interest: {formatRate(offer.interest_rate)}</Text>
              <Text style={styles.modalDetail}>EMI: {offer.emi ? formatCurrency(Number(offer.emi)) : '—'} / month</Text>
            </View>

            <View style={styles.modalActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setConfirmVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Button
                title="Accept Offer"
                onPress={handleAccept}
                style={styles.confirmBtn}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  banner: {
    flexDirection: 'row', alignItems: 'center', borderRadius: spacing.sm,
    padding: spacing.sm, marginBottom: spacing.lg,
  },
  bannerSuccess: { backgroundColor: 'rgba(34,197,94,0.08)', borderColor: colors.success, borderWidth: 1 },
  bannerError:   { backgroundColor: 'rgba(239,68,68,0.08)',  borderColor: colors.error,   borderWidth: 1 },
  bannerText:    { ...typography.body, fontWeight: '600' },
  header: { alignItems: 'center', marginBottom: spacing.xl, marginTop: spacing.lg },
  lenderName: { ...typography.labelSmall, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.xs },
  amount: { ...typography.h1, color: colors.textPrimary, marginBottom: spacing.xs },
  emiLabel: { ...typography.body, color: colors.textSecondary },
  card: { padding: spacing.lg, marginBottom: spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: spacing.sm },
  rowLabel: { ...typography.body, color: colors.textSecondary, flex: 1 },
  rowValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', flex: 1, textAlign: 'right' },
  divider: { height: 1, backgroundColor: colors.border },
  disclaimer: { ...typography.labelSmall, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.xl, marginTop: spacing.sm },
  footer: { padding: spacing.lg, paddingBottom: spacing.xl, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: spacing.xl },
  modal: { width: '100%', padding: spacing.xl },
  modalTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  modalBody: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
  modalSummary: { backgroundColor: colors.background, borderRadius: spacing.sm, padding: spacing.md, marginBottom: spacing.lg, gap: spacing.xs },
  modalDetail: { ...typography.body, color: colors.textPrimary },
  modalActions: { flexDirection: 'row', gap: spacing.md },
  cancelBtn: { flex: 1, paddingVertical: spacing.md, alignItems: 'center', borderRadius: spacing.sm, borderWidth: 1, borderColor: colors.border },
  cancelText: { ...typography.body, color: colors.textSecondary, fontWeight: '600' },
  confirmBtn: { flex: 1 },
});
