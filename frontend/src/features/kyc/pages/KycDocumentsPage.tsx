import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyKyc, useSubmitDocument, useSubmitKycPackage, useRemoveDocument } from '../hooks/useKyc';
import { documentsService } from '../../documents/services';
import { Document } from '../../documents/types';
import { userApi, UserProfileUpdate, UserAddress } from '../../../services/userApi';
import { useAuthStore } from '../../../store/authStore';
import { DocumentUploadCard } from '../components/DocumentUploadCard';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';
import { SelfieCapture } from '../components/SelfieCapture';
import { InputField } from '../../../components/ui/InputField';
import { DatePicker } from '../../../components/ui/DatePicker';
import '../../documents/styles/documents.css';
import { Badge, CheckCircle, Contact, FileCheck } from 'lucide-react';
import { Select } from '../../../components/ui/Select';

const KYC_IDENTITY_DOCS = [
  { id: 'PAN', title: 'PAN Card', icon: Badge, required: true },
  { id: 'AADHAAR', title: 'Aadhaar / ID', icon: Contact, required: true },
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
  
  const [addressDetails, setAddressDetails] = useState<UserAddress>({
    address_type: 'CURRENT',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'IN'
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const profile = await userApi.getProfile();
        setPersonalDetails({
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          dob: profile.dob || '',
          gender: profile.gender || 'MALE',
        });
        const addresses = await userApi.getAddresses();
        if (addresses && addresses.length > 0) {
          setAddressDetails(addresses[0]);
        }
      } catch (e) {
        // Ignore if not found
      }
    };
    fetchUserData();
  }, []);


  const { data: kycRecords, isLoading: isLoadingKyc, refetch: refetchKyc } = useMyKyc();
  const submitDocMutation = useSubmitDocument();
  const submitPackageMutation = useSubmitKycPackage();
  const removeMutation = useRemoveDocument();

  const [previewDoc, setPreviewDoc] = useState<{ id: string, title: string } | null>(null);

  const [isRetakingSelfie, setIsRetakingSelfie] = useState(false);
  const [selfieUrl, setSelfieUrl] = useState<string | null>(null);

  useEffect(() => {
    if (currentStep === 3 && !isRetakingSelfie) {
      const kycRecord = kycRecords?.find(k => k.kyc_type === 'SELFIE' && k.status !== 'REMOVED');
      if (kycRecord && kycRecord.document_id) {
        documentsService.getViewUrl(kycRecord.document_id)
          .then(res => setSelfieUrl(res.url))
          .catch(console.error);
      }
    }
  }, [currentStep, isRetakingSelfie, kycRecords]);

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
      if (addressDetails.id) {
        await userApi.updateAddress(addressDetails.id, addressDetails);
      } else {
        await userApi.addAddress(addressDetails);
      }
      setCurrentStep(2);
    } catch (err: any) {
      alert(err?.message || 'Failed to update profile or address');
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
          {user?.kyc_status === 'APPROVED' ? <CheckCircle size={64} style={{ marginBottom: '1rem' }} aria-hidden="true" /> : <FileCheck size={64} style={{ marginBottom: '1rem' }} aria-hidden="true" />}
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
            rejectionReason={status.reason as string | undefined}
            filename={filename}
          />
          {index < docs.length - 1 && <div style={{ height: '1px', backgroundColor: 'var(--border)' }} />}
        </React.Fragment>
      );
    });
  }

  const identityDocsComplete = KYC_IDENTITY_DOCS.filter(d => d.required).every(d => 
    ['UPLOADED', 'UNDER_REVIEW', 'VERIFIED', 'MOCK_VERIFIED'].includes(getDocumentStatus(d.id).state)
  );
  const selfieComplete = ['UPLOADED', 'UNDER_REVIEW', 'VERIFIED', 'MOCK_VERIFIED'].includes(getDocumentStatus('SELFIE').state);
  const canSubmitKyc = identityDocsComplete && selfieComplete;
  
  let progressPercent = 33;
  if (currentStep === 2) progressPercent = 66;
  if (currentStep === 3) progressPercent = 100;

  return (
    <div className="page-container" style={{ maxWidth: '700px', margin: '0 auto', paddingTop: '2rem' }}>
      
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Complete your KYC</h1>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          <span>Step {currentStep} of 3</span>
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
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
              <InputField 
                label="First Name"
                type="text"
                required
                value={personalDetails.first_name}
                onChange={e => setPersonalDetails({...personalDetails, first_name: e.target.value})}
              />
              <InputField 
                label="Last Name"
                type="text"
                required
                value={personalDetails.last_name}
                onChange={e => setPersonalDetails({...personalDetails, last_name: e.target.value})}
              />
            </div>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <DatePicker 
                label="Date of Birth"
                required
                value={personalDetails.dob || ''}
                onChange={date => setPersonalDetails({...personalDetails, dob: date})}
              />
              <Select
                label="Gender"
                value={personalDetails.gender}
                onChange={e => setPersonalDetails({...personalDetails, gender: e.target.value})}
                options={[
                  { label: 'Male', value: 'MALE' },
                  { label: 'Female', value: 'FEMALE' },
                  { label: 'Other', value: 'OTHER' }
                ]}
                style={{ margin: 0 }}
              />
            </div>

            <h3 style={{ fontSize: '1.25rem', margin: '1rem 0 0' }}>Address Details</h3>
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr', gap: '1.5rem', marginBottom: '0.5rem' }}>
              <InputField 
                label="Address Line 1"
                type="text"
                required
                value={addressDetails.address_line1}
                onChange={e => setAddressDetails({...addressDetails, address_line1: e.target.value})}
              />
              <InputField 
                label="Address Line 2 (Optional)"
                type="text"
                value={addressDetails.address_line2 || ''}
                onChange={e => setAddressDetails({...addressDetails, address_line2: e.target.value})}
              />
            </div>
            
            <div className="grid-responsive" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
              <InputField 
                label="City"
                type="text"
                required
                value={addressDetails.city}
                onChange={e => setAddressDetails({...addressDetails, city: e.target.value})}
              />
              <InputField 
                label="State"
                type="text"
                required
                value={addressDetails.state}
                onChange={e => setAddressDetails({...addressDetails, state: e.target.value})}
              />
              <InputField 
                label="PIN Code"
                type="text"
                required
                value={addressDetails.postal_code}
                onChange={e => setAddressDetails({...addressDetails, postal_code: e.target.value})}
              />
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
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem 0', whiteSpace: 'pre-line' }}>Submit clear and readable documents for your identity verification.</p>
            
            <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)', fontSize: '1.2rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>Identity</h4>
            {renderDocumentList(KYC_IDENTITY_DOCS)}
            
            <div style={{ height: '2rem' }} />
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(1)} style={{ padding: '0.75rem 2rem', width: 'auto', flex: '0 0 auto' }}>Back</button>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flex: 1 }}>
                <button 
                  className="btn btn-primary" 
                  style={{ width: 'auto', padding: '0.75rem 3rem' }} 
                  onClick={() => setCurrentStep(3)}
                  disabled={!identityDocsComplete}
                >
                  Next: Take Selfie
                </button>
                {!identityDocsComplete && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                    Please upload all required identity documents to continue.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: '1.5rem', margin: '0 0 0.5rem 0' }}>Take a Selfie</h3>
            <p style={{ color: 'var(--text-secondary)', margin: '0 0 2rem 0', whiteSpace: 'pre-line' }}>We need a clear photo of your face for identity verification.</p>
            
            {selfieComplete && !isRetakingSelfie ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{
                  width: '100%',
                  maxWidth: '400px',
                  aspectRatio: '3/4',
                  backgroundColor: 'var(--bg-secondary)',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  position: 'relative',
                  boxShadow: 'var(--shadow-inset)'
                }}>
                  {selfieUrl ? (
                    <img src={selfieUrl} alt="Uploaded selfie" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>Loading...</div>
                  )}
                </div>
                <div style={{ marginTop: '1.5rem', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', color: 'var(--success)', textAlign: 'center', fontWeight: 500, width: '100%', maxWidth: '400px' }}>
                  <CheckCircle size={17} aria-hidden="true" /> Selfie uploaded successfully!
                </div>
                <button 
                  type="button" 
                  className="btn btn-secondary" 
                  onClick={() => setIsRetakingSelfie(true)}
                  style={{ marginTop: '1.5rem', width: '100%', maxWidth: '400px', padding: '0.75rem' }}
                >
                  Retake Photo
                </button>
              </div>
            ) : (
              <SelfieCapture 
                isUploading={uploadingDocId === 'SELFIE'}
                onCapture={async (file) => {
                  try {
                    setUploadingDocId('SELFIE');
                    const doc = await documentsService.uploadDocument('SELFIE', file);
                    await submitDocMutation.mutateAsync({
                      kyc_type: 'SELFIE',
                      document_id: doc.id,
                      provider: 'MANUAL'
                    });
                    setIsRetakingSelfie(false);
                    await refetchKyc();
                  } catch (err: any) {
                    console.error(err);
                    alert(err?.message || 'Failed to upload selfie.');
                  } finally {
                    setUploadingDocId(null);
                  }
                }}
              />
            )}
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2.5rem', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <button className="btn btn-secondary" onClick={() => setCurrentStep(2)} style={{ padding: '0.75rem 2rem', width: 'auto', flex: '0 0 auto' }}>Back</button>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flex: 1 }}>
                <button 
                  className="btn btn-primary" 
                  style={{ width: 'auto', padding: '0.75rem 3rem' }} 
                  onClick={handleSubmitKyc}
                  disabled={!canSubmitKyc || submitPackageMutation.isPending}
                >
                  {submitPackageMutation.isPending ? 'Submitting your KYC...' : 'Submit KYC'}
                </button>
                {!canSubmitKyc && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                    Please take your selfie to submit KYC.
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
