import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
// import * as ImagePicker from 'expo-image-picker'; // Add if needed later
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';
import { useDocumentTypes, useRequestPresignedUrl, useUploadToS3, useConfirmUpload } from '@/hooks/useDocuments';

export default function UploadDocumentScreen() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  
  const { data: documentTypes, isLoading: isLoadingTypes } = useDocumentTypes();
  const presignedMutation = useRequestPresignedUrl();
  const uploadMutation = useUploadToS3();
  const confirmMutation = useConfirmUpload();

  const handlePickDocument = async (method: 'file' | 'camera' | 'gallery') => {
    if (!selectedType) return;
    
    try {
      let fileUri = '';
      let fileName = '';
      let mimeType = '';
      let fileSize = 0;

      if (method === 'file' || method === 'gallery') {
        const result = await DocumentPicker.getDocumentAsync({
          type: method === 'gallery' ? 'image/*' : '*/*',
          copyToCacheDirectory: true,
        });
        
        if (result.canceled) return;
        
        const asset = result.assets[0];
        fileUri = asset.uri;
        fileName = asset.name;
        mimeType = asset.mimeType || 'application/octet-stream';
        fileSize = asset.size || 0;
      } else {
        // Implement camera using expo-image-picker if required
        Alert.alert('Camera', 'Camera upload not fully implemented in this demo.');
        return;
      }

      // Step 1: Request Presigned URL
      const presignResponse = await presignedMutation.mutateAsync({
        filename: fileName,
        document_type_code: selectedType,
        file_size_bytes: fileSize,
        content_type: mimeType,
      });

      // Step 2: Upload to S3
      await uploadMutation.mutateAsync({
        presignedUrl: presignResponse.presigned_url,
        fileUri,
        contentType: mimeType,
      });

      // Step 3: Confirm upload
      await confirmMutation.mutateAsync({
        document_id: presignResponse.document_id,
        version_id: presignResponse.version_id,
      });

      Alert.alert('Success', 'Document uploaded and verified successfully!', [
        { text: 'OK', onPress: () => router.push('/(app)/documents/review') }
      ]);

    } catch (error: any) {
      console.error(error);
      Alert.alert('Upload Failed', error?.message || 'Failed to upload document.');
    }
  };

  const isUploading = presignedMutation.isPending || uploadMutation.isPending || confirmMutation.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        
        <Text style={styles.title}>Upload Document</Text>
        <Text style={styles.subtitle}>Step 2 of 3: Select the type of document you want to upload.</Text>

        {isLoadingTypes ? (
          <Text style={{ color: colors.textSecondary }}>Loading document types...</Text>
        ) : (
          <Card style={styles.card}>
            {documentTypes?.filter(t => t.is_active).map((type, index, arr) => (
              <View key={type.code}>
                <Pressable
                  style={styles.typeRow}
                  onPress={() => setSelectedType(type.code)}
                >
                  <View>
                    <Text style={styles.typeText}>{type.name}</Text>
                    {type.description && <Text style={styles.typeDesc}>{type.description}</Text>}
                  </View>
                  <View style={[
                    styles.radio,
                    selectedType === type.code && styles.radioSelected
                  ]}>
                    {selectedType === type.code && <View style={styles.radioInner} />}
                  </View>
                </Pressable>
                {index < arr.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </Card>
        )}

        {selectedType && (
          <View style={styles.actionSection}>
            <Text style={styles.sectionTitle}>Choose Upload Method</Text>
            
            {isUploading ? (
              <View style={styles.uploadingContainer}>
                <Text style={styles.uploadingText}>Uploading document... Please wait.</Text>
                {/* You could add an ActivityIndicator here */}
              </View>
            ) : (
              <View style={styles.actionGrid}>
                <Pressable style={styles.actionBox} onPress={() => handlePickDocument('camera')}>
                  <View style={styles.actionIconContainer}>
                    <Ionicons name="camera-outline" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.actionText}>Take Photo</Text>
                </Pressable>

                <Pressable style={styles.actionBox} onPress={() => handlePickDocument('gallery')}>
                  <View style={styles.actionIconContainer}>
                    <Ionicons name="image-outline" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.actionText}>Gallery</Text>
                </Pressable>

                <Pressable style={styles.actionBox} onPress={() => handlePickDocument('file')}>
                  <View style={styles.actionIconContainer}>
                    <Ionicons name="folder-outline" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.actionText}>Choose File</Text>
                </Pressable>
              </View>
            )}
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
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  card: {
    padding: 0,
    marginBottom: spacing.xl,
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  typeText: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
  },
  typeDesc: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.lg,
  },
  actionSection: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  actionGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  actionBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(37, 99, 235, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  actionText: {
    ...typography.labelSmall,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  uploadingContainer: {
    padding: spacing.xl,
    alignItems: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: spacing.md,
  },
  uploadingText: {
    ...typography.bodyLarge,
    color: colors.primary,
  }
});
