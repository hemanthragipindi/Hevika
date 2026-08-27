import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useMyDocuments, useRequestPresignedUrl, useUploadToS3, useConfirmUpload } from '@/hooks/useDocuments';
import { useMyKyc, useSubmitKyc } from '@/hooks/useKyc';

const KYC_REQUIRED_DOCUMENTS = [
  { id: 'PAN', title: 'PAN Card', icon: 'card-outline' as any },
  { id: 'AADHAAR', title: 'Aadhaar / ID', icon: 'id-card-outline' as any },
  { id: 'ADDRESS_PROOF', title: 'Address Proof', icon: 'home-outline' as any },
  { id: 'INCOME_PROOF', title: 'Income Proof', icon: 'document-text-outline' as any },
];

export default function KycDocumentsScreen() {
  const router = useRouter();
  
  const { data: documents, isLoading: isLoadingDocs } = useMyDocuments();
  const { data: kycRecords, isLoading: isLoadingKyc, refetch: refetchKyc } = useMyKyc();
  
  const presignedMutation = useRequestPresignedUrl();
  const uploadMutation = useUploadToS3();
  const confirmMutation = useConfirmUpload();
  const submitKycMutation = useSubmitKyc();

  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  const getDocumentStatus = (docId: string) => {
    const kycRecord = kycRecords?.find(k => k.kyc_type === docId);
    if (kycRecord) {
      if (kycRecord.status === 'VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: colors.success };
      if (kycRecord.status === 'REJECTED') return { state: 'REJECTED', label: 'Rejected', color: colors.error };
      return { state: 'UNDER_REVIEW', label: 'Under review', color: colors.warning };
    }
    
    const doc = documents?.find(d => d.document_type_id === docId);
    if (doc) {
      return { state: 'UPLOADED', label: 'Uploaded', color: colors.primary, documentId: doc.id };
    }
    
    return { state: 'NOT_UPLOADED', label: 'Not uploaded', color: colors.textTertiary };
  };

  const handleUpload = async (docId: string) => {
    try {
      setUploadingDocId(docId);
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        setUploadingDocId(null);
        return;
      }
      
      const asset = result.assets[0];
      
      // Step 1: Request Presigned URL
      const presignResponse = await presignedMutation.mutateAsync({
        filename: asset.name,
        document_type_code: docId,
        file_size_bytes: asset.size || 0,
        content_type: asset.mimeType || 'application/octet-stream',
      });

      // Step 2: Upload to S3
      await uploadMutation.mutateAsync({
        presignedUrl: presignResponse.presigned_url,
        fileUri: asset.uri,
        contentType: asset.mimeType || 'application/octet-stream',
      });

      // Step 3: Confirm upload
      await confirmMutation.mutateAsync({
        document_id: presignResponse.document_id,
        version_id: presignResponse.version_id,
      });

    } catch (error: any) {
      console.error(error);
      Alert.alert('Upload Failed', error?.message || 'Failed to upload document.');
    } finally {
      setUploadingDocId(null);
    }
  };

  const handleSubmitKyc = async () => {
    try {
      // Find all uploaded but not yet submitted documents
      const docsToSubmit = KYC_REQUIRED_DOCUMENTS.map(req => {
        const status = getDocumentStatus(req.id);
        return { req, status };
      }).filter(item => item.status.state === 'UPLOADED');

      if (docsToSubmit.length === 0) {
        Alert.alert('No new documents', 'Please upload required documents before submitting.');
        return;
      }

      for (const item of docsToSubmit) {
        if (item.status.documentId) {
          await submitKycMutation.mutateAsync({
            kyc_type: item.req.id,
            document_id: item.status.documentId,
          });
        }
      }

      Alert.alert('Success', 'Your KYC documents have been submitted for review.');
      refetchKyc();
    } catch (error: any) {
      console.error(error);
      Alert.alert('Submission Failed', error?.message || 'Failed to submit KYC.');
    }
  };

  const isReadyToSubmit = useMemo(() => {
    // Check if at least one document is uploaded and ready to be submitted
    return KYC_REQUIRED_DOCUMENTS.some(req => getDocumentStatus(req.id).state === 'UPLOADED');
  }, [documents, kycRecords]);

  if (isLoadingDocs || isLoadingKyc) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <Text style={styles.title}>Complete your KYC</Text>
        
        <View style={styles.checklist}>
          <View style={styles.checkItem}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.checkText}>Basic Details</Text>
          </View>
          <View style={styles.checkItem}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text style={styles.checkText}>Personal Information</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Documents</Text>

        <Card style={styles.card}>
          {KYC_REQUIRED_DOCUMENTS.map((req, index) => {
            const status = getDocumentStatus(req.id);
            const isUploading = uploadingDocId === req.id;
            
            return (
              <View key={req.id}>
                <View style={styles.docRow}>
                  <View style={styles.docInfo}>
                    <Text style={styles.docTitle}>{req.title}</Text>
                    
                    <View style={styles.statusRow}>
                      {status.state === 'VERIFIED' && <Ionicons name="checkmark" size={16} color={status.color} />}
                      {status.state === 'UPLOADED' && <Ionicons name="checkmark" size={16} color={status.color} />}
                      {status.state === 'UNDER_REVIEW' && <Ionicons name="hourglass-outline" size={16} color={status.color} />}
                      {status.state === 'REJECTED' && <Ionicons name="close" size={16} color={status.color} />}
                      {status.state === 'NOT_UPLOADED' && <Ionicons name="ellipse-outline" size={16} color={status.color} />}
                      
                      <Text style={[styles.statusText, { color: status.color, marginLeft: 4 }]}>
                        {status.label}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.docAction}>
                    {isUploading ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (status.state === 'NOT_UPLOADED' || status.state === 'REJECTED') ? (
                      <Pressable 
                        style={styles.uploadBtn}
                        onPress={() => handleUpload(req.id)}
                      >
                        <Text style={styles.uploadBtnText}>Upload</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
                
                {status.state === 'REJECTED' && (
                  <View style={styles.rejectedBox}>
                    <Text style={styles.rejectedText}>Reason: Document is unclear. Please upload a better copy.</Text>
                  </View>
                )}

                {index < KYC_REQUIRED_DOCUMENTS.length - 1 && <View style={styles.divider} />}
              </View>
            );
          })}
        </Card>

        <View style={styles.footer}>
          <Button
            title={submitKycMutation.isPending ? "Submitting..." : "Submit KYC"}
            onPress={handleSubmitKyc}
            disabled={!isReadyToSubmit || submitKycMutation.isPending}
          />
        </View>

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
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  checklist: {
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  card: {
    padding: 0,
    marginBottom: spacing.xl,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  docInfo: {
    flex: 1,
  },
  docTitle: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    ...typography.labelSmall,
  },
  docAction: {
    minWidth: 80,
    alignItems: 'flex-end',
  },
  uploadBtn: {
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: spacing.sm,
  },
  uploadBtnText: {
    ...typography.label,
    color: colors.primary,
  },
  rejectedBox: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: spacing.sm,
  },
  rejectedText: {
    ...typography.labelSmall,
    color: colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.lg,
  },
  footer: {
    marginTop: spacing.xl,
    marginBottom: spacing['2xl'],
  }
});
