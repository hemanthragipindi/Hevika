import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyKyc, useSubmitDocument, useSubmitKycPackage, useRemoveDocument } from '../hooks/useKyc';
import { documentsService } from '../../documents/services';
import { Document } from '../../documents/types';
import { userApi, UserProfileUpdate } from '../../../services/userApi';
import { useAuthStore } from '../../../store/authStore';
import { DocumentUploadCard } from '../components/DocumentUploadCard';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';
import '../../documents/styles/documents.css';

const KYC_IDENTITY_DOCS = [
  { id: 'PAN', title: 'PAN Card', icon: '🪪', required: true },
  { id: 'AADHAAR', title: 'Aadhaar / ID', icon: '🆔', required: true },
];

const KYC_ADDITIONAL_DOCS = [
  { id: 'ADDRESS_PROOF', title: 'Address Proof', icon: '🏠', required: true },
];

export const KycDocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1 State
  const [personalDetails, setPersonalDetails] = useState<UserProfileUpdate>({
    first_name: '',
    last_name: '',
    dob: '',
    gender: 'MALE',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const { data: kycRecords, isLoading: isLoadingKyc, refetch: refetchKyc } = useMyKyc();
  const submitDocMutation = useSubmitDocument();
  const submitPackageMutation = useSubmitKycPackage();
  const removeMutation = useRemoveDocument();

  const [previewDoc, setPreviewDoc] = useState<{ id: string, title: string } | null>(null);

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
    const kycRecord = kycRecords?.find(k => k.kyc_type === docId && k.status !== 'REMOVED');
    if (kycRecord) {
      if (kycRecord.status === 'VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: 'var(--success)', documentId: kycRecord.document_id };
      if (kycRecord.status === 'MOCK_VERIFIED') return { state: 'VERIFIED', label: 'Verified', color: 'var(--success)', documentId: kycRecord.document_id };
      if (kycRecord.status === 'REJECTED') {
        const rejectionReason = kycRecord.attempts?.find(a => a.status === 'REJECTED')?.error_code || 'Verification failed.';
        return { state: 'REJECTED', label: 'Rejected', color: 'var(--error)', documentId: kycRecord.document_id, reason: rejectionReason };
      }
      if (kycRecord.status === 'UNDER_REVIEW') return { state: 'UNDER_REVIEW', label: 'Under review', color: 'var(--warning)', documentId: kycRecord.document_id };
      return { state: kycRecord.status, label: kycRecord.status, color: 'var(--primary)', documentId: kycRecord.document_id };
    }
    
    return { state: 'NOT_UPLOADED', label: 'Not uploaded', color: 'var(--text-tertiary)' };
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await userApi.updateProfile(personalDetails);
      setCurrentStep(2);
    } catch (err: any) {
      alert(err?.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, docId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingDocId(docId);
      const doc = await documentsService.uploadDocument(docId, file);
      
      // Trigger Verification Provider automatically after upload
      await submitDocMutation.mutateAsync({
        kyc_type: docId,
        document_id: doc.id,
        provider: 'MANUAL'
      });

      const docs = await documentsService.getDocuments();
      setDocuments(docs);
      await refetchKyc();
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Failed to upload document. Please check your connection and try again.');
    } finally {
      setUploadingDocId(null);
      e.target.value = '';
    }
  };

  const handleRemoveDocument = async (docId: string) => {
    try {
      await removeMutation.mutateAsync(docId);
      await refetchKyc();
    } catch (err: any) {
      console.error(err);
      alert(err?.message || 'Failed to remove document.');
    }
  };

  const handleSubmitKyc = async () => {
    try {
      await submitPackageMutation.mutateAsync();
      alert('Your KYC documents have been submitted for review.');
      
      if (user) {
        useAuthStore.getState().setUser({ ...user, kyc_status: 'UNDER_REVIEW' });
      }
      
      navigate('/dashboard');
    } catch (error: any) {
      console.error(error);
      alert(error?.message || 'Failed to submit KYC.');
    }
  };

  if (isLoadingDocs || isLoadingKyc) {
    return <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}><p>Loading KYC data...</p></div>;
  }

  if (user?.kyc_status === 'UNDER_REVIEW' || user?.kyc_status === 'APPROVED') {
    return (
      <div className="page-container" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center' }}>
        <div className="card" style={{ padding: '3rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>{user?.kyc_status === 'APPROVED' ? '✅' : '✓'}</div>
          <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>
            {user?.kyc_status === 'APPROVED' ? 'KYC Approved' : 'KYC Submitted Successfully'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
            {user?.kyc_status === 'APPROVED' 
              ? 'Your identity has been verified. You can now explore your credit options.' 
              : 'Your documents have been submitted and are now being reviewed by the Hevika team.\n\nKYC Status: UNDER REVIEW\n\nYou don\'t need to do anything right now. We\'ll notify you once the review is complete.'}
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/dashboard')} style={{ padding: '0.75rem 2rem' }}>Go to Dashboard</button>
        </div>
      </div>
    );
  }

  const handleDigilockerVerify = async (docId: string, documentId: string) => {
    try {
      await submitDocMutation.mutateAsync({
        kyc_type: docId,
        document_id: documentId,
        provider: 'DIGILOCKER'
      });
      await refetchKyc();
      alert('Document verified via DigiLocker successfully!');
    } catch (err: any) {
      alert(err?.message || 'Failed to verify with DigiLocker');
    }
  };

  const renderDocumentList = (docs: typeof KYC_IDENTITY_DOCS) => {
    return docs.map((req, index) => {
      const status = getDocumentStatus(req.id);
      const isUploading = uploadingDocId === req.id;
      
      const doc = documents.find(d => d.id === status.documentId);
      const latestVersion = doc?.versions?.sort((a, b) => b.version_number - a.version_number)[0];
      const filename = latestVersion?.original_filename;

      return (
        <React.Fragment key={req.id}>
          <DocumentUploadCard
            id={req.id}
            title={req.title}
            icon={req.icon}
            statusState={status.state}
            statusLabel={status.label}
            statusColor={status.color}
            isUploading={isUploading}
            onFileChange={handleFileChange}
            onView={status.documentId ? () => setPreviewDoc({ id: status.documentId as string, title: req.title }) : undefined}
            onRemove={() => handleRemoveDocument(req.id)}
            onDigilockerVerify={status.documentId ? () => handleDigilockerVerify(req.id, status.documentId as string) : undefined}
            rejectionReason={status.reason as string | undefined}
            filename={filename}
          />
          {index < docs.length - 1 && <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />}
        </React.Fragment>
      );
    });
  }

  const requiredDocs = [...KYC_IDENTITY_DOCS, ...KYC_ADDITIONAL_DOCS].filter(d => d.required).map(d => d.id);
  const allDocs = [...KYC_IDENTITY_DOCS, ...KYC_ADDITIONAL_DOCS];
  const uploadedDocs = allDocs.filter(d => ['UPLOADED', 'UNDER_REVIEW', 'VERIFIED', 'MOCK_VERIFIED'].includes(getDocumentStatus(d.id).state)).map(d => d.id);
  const canSubmit = requiredDocs.every(id => uploadedDocs.includes(id));
  const progressPercent = (uploadedDocs.length / requiredDocs.length) * 100;

  return (
    <div className="page-container" style={{ maxWidth: '700px', margin: '0 auto', paddingTop: '2rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Complete your KYC</h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          <span>Step {currentStep} of 2</span>
          <span>{Math.round(progressPercent)}%</span>
        </div>
        <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px', overflow: 'hidden' }}>
          <div style={{ width: `${progressPercent}%`, height: '100%', backgroundColor: 'var(--primary)', transition: 'width 0.3s ease' }} />
        </div>
      </div>

      <div className="card" style={{ padding: '2rem' }}>
        
        {currentStep === 1 && (
          <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} onSubmit={handleProfileSubmit}>
            <h3 style={{ fontSize: '1.5rem', margin: 0 }}>Personal Details</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Ensure these match your official identity documents.</p>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>First Name</label>
                <input type="text" className="input-field" required value={personalDetails.first_name} onChange={e => setPersonalDetails({...personalDetails, first_name: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Last Name</label>
                <input type="text" className="input-field" required value={personalDetails.last_name} onChange={e => setPersonalDetails({...personalDetails, last_name: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
            </div>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Date of Birth</label>
                <input type="date" className="input-field" required value={personalDetails.dob} onChange={e => setPersonalDetails({...personalDetails, dob: e.target.value})} style={{ padding: '0.75rem' }} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label style={{ fontSize: '0.9rem', fontWeight: 500, marginBottom: '0.5rem', display: 'block' }}>Gender</label>
                <select className="input-field" value={personalDetails.gender} onChange={e => setPersonalDetails({...personalDetails, gender: e.target.value})} style={{ padding: '0.75rem' }}>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button type="submit" className="btn btn-primary" disabled={isSavingProfile} style={{ padding: '0.75rem 2rem' }}>
                {isSavingProfile ? 'Saving...' : 'Continue to Documents'}
              </button>
            </div>
          </form>
        )}

        {currentStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0' }}>Upload your documents</h3>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem 0', whiteSpace: 'pre-line' }}>Submit clear and readable documents for identity,{'\n'}address and income verification.</p>
            
            <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.2rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>Identity</h4>
            {renderDocumentList(KYC_IDENTITY_DOCS)}
            
            <div style={{ height: '2rem' }} />
            
            <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.2rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>Address & Income</h4>
            {renderDocumentList(KYC_ADDITIONAL_DOCS)}
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(1)} style={{ padding: '0.75rem 2rem' }}>Back</button>
              
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ width: '100%', padding: '0.75rem 2rem' }} 
                  onClick={handleSubmitKyc}
                  disabled={!canSubmit || submitPackageMutation.isPending}
                >
                  {submitPackageMutation.isPending ? 'Submitting your KYC...' : 'Submit KYC'}
                </button>
                {!canSubmit && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    {allDocs.filter(d => getDocumentStatus(d.id).state === 'NOT_UPLOADED').length} documents remaining.
                    <br />Please upload all required documents before submitting your KYC.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
      
      {previewDoc && (
        <DocumentPreviewModal
          documentId={previewDoc.id}
          title={previewDoc.title}
          onClose={() => setPreviewDoc(null)}
        />
      )}
    </div>
  );
};
