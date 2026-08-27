import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyKyc, useSubmitKyc } from '../hooks/useKyc';
import { documentsService } from '../../documents/services';
import { Document } from '../../documents/types';
import '../../documents/styles/documents.css'; // Reuse existing document styles

const KYC_REQUIRED_DOCUMENTS = [
  { id: 'PAN', title: 'PAN Card', icon: '🪪' },
  { id: 'AADHAAR', title: 'Aadhaar / ID', icon: '🆔' },
  { id: 'ADDRESS_PROOF', title: 'Address Proof', icon: '🏠' },
  { id: 'INCOME_PROOF', title: 'Income Proof', icon: '📄' },
];

export const KycDocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);

  const { data: kycRecords, isLoading: isLoadingKyc, refetch: refetchKyc } = useMyKyc();
  const submitKycMutation = useSubmitKyc();

  // Load documents
  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const docs = await documentsService.getDocuments();
        setDocuments(docs);
      } catch (err) {
        console.error('Failed to load documents', err);
      } finally {
        setIsLoadingDocs(false);
      }
    };
    fetchDocs();
  }, []);

  const getDocumentStatus = (docId: string) => {
    const kycRecord = kycRecords?.find(k => k.kyc_type === docId);
    if (kycRecord) {
      if (kycRecord.status === 'VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: 'var(--success)' };
      if (kycRecord.status === 'REJECTED') return { state: 'REJECTED', label: 'Rejected', color: 'var(--error)' };
      return { state: 'UNDER_REVIEW', label: 'Under review', color: 'var(--warning)' };
    }
    
    const doc = documents?.find(d => d.document_type_id === docId);
    if (doc) {
      return { state: 'UPLOADED', label: 'Uploaded', color: 'var(--primary)', documentId: doc.id };
    }
    
    return { state: 'NOT_UPLOADED', label: 'Not uploaded', color: 'var(--text-tertiary)' };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, docId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingDocId(docId);
      await documentsService.uploadDocument(docId, file);
      
      // Refresh documents after upload
      const docs = await documentsService.getDocuments();
      setDocuments(docs);
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Failed to upload document.');
    } finally {
      setUploadingDocId(null);
      // Reset input
      e.target.value = '';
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
        alert('Please upload required documents before submitting.');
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

      alert('Your KYC documents have been submitted for review.');
      refetchKyc();
    } catch (error: any) {
      console.error(error);
      alert(error?.message || 'Failed to submit KYC.');
    }
  };

  const isReadyToSubmit = useMemo(() => {
    return KYC_REQUIRED_DOCUMENTS.some(req => getDocumentStatus(req.id).state === 'UPLOADED');
  }, [documents, kycRecords]);

  if (isLoadingDocs || isLoadingKyc) {
    return (
      <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <p>Loading KYC data...</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="section stack-v" style={{ gap: '0.5rem' }}>
        <h1 className="section-title" style={{ margin: 0 }}>Complete your KYC</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Upload required documents to verify your identity</p>
      </div>

      <div className="card stack-v" style={{ gap: '1.5rem' }}>
        <div className="stack-v" style={{ gap: '0.5rem' }}>
          <div className="stack-h" style={{ alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span style={{ color: 'var(--text-secondary)' }}>Basic Details</span>
          </div>
          <div className="stack-h" style={{ alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: 'var(--success)' }}>✓</span>
            <span style={{ color: 'var(--text-secondary)' }}>Personal Information</span>
          </div>
        </div>

        <h3 style={{ fontSize: '1.25rem', margin: '1rem 0 0.5rem 0', color: 'var(--text-primary)' }}>Documents</h3>

        <div className="stack-v" style={{ gap: '1rem' }}>
          {KYC_REQUIRED_DOCUMENTS.map((req, index) => {
            const status = getDocumentStatus(req.id);
            const isUploading = uploadingDocId === req.id;

            return (
              <React.Fragment key={req.id}>
                <div className="stack-h" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                  <div className="stack-h" style={{ gap: '1rem', alignItems: 'center' }}>
                    <div style={{ fontSize: '1.5rem' }}>{req.icon}</div>
                    <div className="stack-v">
                      <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{req.title}</span>
                      <span className="status-badge" style={{ backgroundColor: 'transparent', padding: 0, color: status.color }}>
                        {status.label}
                      </span>
                    </div>
                  </div>

                  <div>
                    {isUploading ? (
                      <span style={{ color: 'var(--text-secondary)' }}>Uploading...</span>
                    ) : (status.state === 'NOT_UPLOADED' || status.state === 'REJECTED') ? (
                      <label className="btn btn-secondary" style={{ cursor: 'pointer', padding: '0.5rem 1rem' }}>
                        Upload
                        <input
                          type="file"
                          style={{ display: 'none' }}
                          onChange={(e) => handleFileChange(e, req.id)}
                        />
                      </label>
                    ) : null}
                  </div>
                </div>

                {status.state === 'REJECTED' && (
                  <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.75rem', borderRadius: '4px', marginTop: '-0.5rem' }}>
                    <span style={{ color: 'var(--error)', fontSize: '0.875rem' }}>Reason: Document is unclear. Please upload a better copy.</span>
                  </div>
                )}

                {index < KYC_REQUIRED_DOCUMENTS.length - 1 && (
                  <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div style={{ marginTop: '2rem' }}>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%' }}
            onClick={handleSubmitKyc}
            disabled={!isReadyToSubmit || submitKycMutation.isPending}
          >
            {submitKycMutation.isPending ? 'Submitting...' : 'Submit KYC'}
          </button>
        </div>

      </div>
    </div>
  );
};
