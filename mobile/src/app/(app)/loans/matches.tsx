import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMatches, useOffers, usePublicLenders } from '@/hooks/useLending';
import { LenderMatchResponse, LoanOfferResponse } from '@/types/lending';

export default function MatchesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const applicationId = params.applicationId as string;

  // Tie polling to screen focus — stops automatically when user navigates away
  const screenActive = useIsFocused();

  const { data: publicLenders } = usePublicLenders();
  const { data: matches, isLoading: matchesLoading, refetch: refetchMatches } = useMatches(applicationId);

  // useOffers polls while screenActive AND no offers yet (stop condition is backend-driven inside the hook)
  const { data: offers, isLoading: offersLoading } = useOffers(applicationId, screenActive);

  const pendingOffers = offers?.filter(o => o.status === 'PENDING') ?? [];
  const acceptedOffer = offers?.find(o => o.status === 'ACCEPTED');

  // Show polling indicator only while we have matches but no offers yet and screen is focused
  const isStillWaiting = !!matches && matches.length > 0 && pendingOffers.length === 0 && !acceptedOffer;

  // Build a lender name lookup from the public lenders list
  const lenderNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    publicLenders?.forEach(l => { map[l.id] = l.name; });
    return map;
  }, [publicLenders]);

  const getLenderName = (id: string) => lenderNameMap[id] ?? 'Lending Partner';

  const getMatchStatusIcon = (status: LenderMatchResponse['status']) => {
    switch (status) {
      case 'ACCEPTED': return { name: 'checkmark-circle' as const, color: colors.success };
      case 'REJECTED': return { name: 'close-circle' as const, color: colors.error };
      default:         return { name: 'time-outline' as const, color: colors.warning };
    }
  };

  const getMatchStatusLabel = (status: LenderMatchResponse['status'], lenderId: string) => {
    const offer = offers?.find(o => o.lender_id === lenderId && o.status === 'PENDING');
    if (offer) return 'Offer available';
    switch (status) {
      case 'ACCEPTED': return 'Offer sent';
      case 'REJECTED': return 'Declined';
      default:         return 'Waiting for response';
    }
  };

  if (matchesLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading lender matches...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={matchesLoading} onRefresh={refetchMatches} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="git-network-outline" size={28} color={colors.primary} />
          </View>
          <Text style={styles.title}>Lender Matches</Text>
          <Text style={styles.subtitle}>
            Your application has been shared with the following lending partners.
          </Text>
        </View>

        {/* If there's an accepted offer, show that prominently */}
        {acceptedOffer && (
          <Card style={styles.acceptedCard}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.acceptedText}> Your offer has been accepted.</Text>
          </Card>
        )}

        {/* Pending offers section */}
        {pendingOffers.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Available Offers</Text>
            {pendingOffers.map((offer: LoanOfferResponse) => (
              <Card key={offer.id} style={styles.offerCard}>
                <View style={styles.offerRow}>
                  <View>
                    <Text style={styles.lenderName}>{getLenderName(offer.lender_id)}</Text>
                    <Text style={styles.offerAmount}>₹{Number(offer.loan_amount).toLocaleString()}</Text>
                    <Text style={styles.offerDetail}>
                      {offer.tenure}mo · {Number(offer.interest_rate).toFixed(2)}% · EMI ₹{offer.emi ? Math.round(Number(offer.emi)).toLocaleString() : '—'}
                    </Text>
                  </View>
                  <Button
                    title="View"
                    onPress={() => router.push(`/(app)/loans/offer-details?offerId=${offer.id}&applicationId=${applicationId}`)}
                    style={styles.viewButton}
                  />
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Matches list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Lending Partners</Text>

          {!matches || matches.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No lender matches found for this application.</Text>
            </Card>
          ) : (
            matches.map((match: LenderMatchResponse) => {
              const icon = getMatchStatusIcon(match.status);
              return (
                <Card key={match.id} style={styles.matchCard}>
                  <View style={styles.matchRow}>
                    <View style={styles.matchInfo}>
                      <Text style={styles.lenderName}>{getLenderName(match.lender_id)}</Text>
                      <Text style={styles.matchStatus}>{getMatchStatusLabel(match.status, match.lender_id)}</Text>
                    </View>
                    <Ionicons name={icon.name} size={24} color={icon.color} />
                  </View>
                </Card>
              );
            })
          )}

          {/* Polling indicator — shown while waiting and screen is focused */}
          {isStillWaiting && screenActive && !offersLoading && (
            <View style={styles.pollingRow}>
              <ActivityIndicator size="small" color={colors.textSecondary} />
              <Text style={styles.pollingText}>Checking for new offers...</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { ...typography.body, color: colors.textSecondary, marginTop: spacing.md },
  scroll: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing['4xl'] },
  header: { alignItems: 'center', marginBottom: spacing['2xl'], marginTop: spacing.lg },
  iconCircle: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md,
  },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.xs },
  subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.xl },
  acceptedCard: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md,
    marginBottom: spacing.lg, backgroundColor: 'rgba(34, 197, 94, 0.08)',
    borderColor: colors.success, borderWidth: 1,
  },
  acceptedText: { ...typography.body, color: colors.success, fontWeight: '600' },
  section: { marginBottom: spacing.xl },
  sectionTitle: { ...typography.labelSmall, color: colors.textSecondary, marginBottom: spacing.sm, textTransform: 'uppercase', letterSpacing: 0.8 },
  offerCard: { padding: spacing.md, marginBottom: spacing.sm },
  offerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  offerAmount: { ...typography.h3, color: colors.textPrimary, marginTop: 2 },
  offerDetail: { ...typography.labelSmall, color: colors.textSecondary, marginTop: 2 },
  viewButton: { paddingHorizontal: spacing.md, minWidth: 70 },
  matchCard: { padding: spacing.md, marginBottom: spacing.sm },
  matchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  matchInfo: { flex: 1 },
  lenderName: { ...typography.bodyLarge, color: colors.textPrimary, fontWeight: '600' },
  matchStatus: { ...typography.labelSmall, color: colors.textSecondary, marginTop: 2 },
  emptyCard: { padding: spacing.lg },
  emptyText: { ...typography.body, color: colors.textSecondary, textAlign: 'center' },
  pollingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: spacing.lg, gap: spacing.sm },
  pollingText: { ...typography.labelSmall, color: colors.textSecondary },
});
