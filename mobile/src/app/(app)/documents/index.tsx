import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMyDocuments } from '@/hooks/useDocuments';
import { DocumentResponse } from '@/types/documents';

function getIconForDocType(typeId: string): any {
  // In a real app we'd map document_type_id to specific icons. 
  // For now, default to a document icon.
  return 'document-text-outline';
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function DocumentsScreen() {
  const router = useRouter();
  
  const { data: documents, isLoading, refetch, isRefetching } = useMyDocuments();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView 
        style={styles.scroll} 
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
        }
      >
        
        <View style={styles.header}>
          <Text style={styles.title}>My Documents</Text>
          <Text style={styles.subtitle}>Upload and manage your KYC and income documents.</Text>
        </View>

        <View style={styles.actionContainer}>
          <Button
            title="+ Upload Document"
            onPress={() => router.push('/(app)/documents/upload')}
          />
        </View>

        <Text style={styles.sectionTitle}>Uploaded Documents</Text>
        
        {isLoading && !isRefetching ? (
          <Text style={{ color: colors.textSecondary }}>Loading documents...</Text>
        ) : documents && documents.length > 0 ? (
          <Card style={styles.listCard}>
            {documents.map((doc, index) => (
              <View key={doc.id}>
                <Pressable 
                  style={({ pressed }) => [styles.listItem, pressed && styles.listPressed]}
                  onPress={() => router.push(`/(app)/documents/${doc.id}`)}
                >
                  <View style={styles.docLeft}>
                    <View style={styles.iconCircle}>
                      <Ionicons name={getIconForDocType(doc.document_type_id)} size={24} color={colors.primary} />
                    </View>
                    <View>
                      <Text style={styles.docName}>Document</Text>
                      <Text style={styles.docType}>Status: {doc.status}</Text>
                      <Text style={styles.docDate}>{formatDate(doc.created_at)}</Text>
                    </View>
                  </View>
                  <View style={styles.docRight}>
                    <View style={[
                      styles.statusBadge,
                      doc.status === 'VERIFIED' ? styles.statusVerified : styles.statusPending
                    ]}>
                      <Text style={[
                        styles.statusText,
                        doc.status === 'VERIFIED' ? styles.textVerified : styles.textPending
                      ]}>
                        {doc.status}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} style={styles.chevron} />
                  </View>
                </Pressable>
                {index < documents.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color={colors.textTertiary} />
            <Text style={styles.emptyTitle}>No Documents Yet</Text>
            <Text style={styles.emptyText}>You haven't uploaded any documents. Upload now to complete your profile.</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing['4xl'],
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  actionContainer: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  listCard: {
    padding: 0,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  listPressed: {
    backgroundColor: colors.surfaceElevated,
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  docName: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  docType: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  docDate: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    marginTop: 2,
  },
  docRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: spacing.sm,
  },
  statusVerified: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  textVerified: {
    ...typography.labelSmall,
    color: colors.success,
  },
  statusPending: {
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
  },
  textPending: {
    ...typography.labelSmall,
    color: colors.warning,
  },
  chevron: {
    marginLeft: spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 80,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing['4xl'],
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptyText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
});
