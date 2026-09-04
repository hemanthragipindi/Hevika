import React, { useState } from 'react';

interface DocumentUploadCardProps {
  id: string;
  title: string;
  icon: string;
  statusState: 'NOT_UPLOADED' | 'UPLOADED' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED' | string;
  statusLabel: string;
  statusColor: string;
  isUploading: boolean;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>, docId: string) => void;
  onView?: () => void;
  onRemove?: () => void;
  onDigilockerVerify?: () => void;
  rejectionReason?: string;
  filename?: string;
}

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({
  id,
  title,
  icon,
  statusState,
  statusLabel,
  statusColor,
  isUploading,
  onFileChange,
  onView,
  onRemove,
  onDigilockerVerify,
  rejectionReason,
  filename
}) => {
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  const handleRemoveClick = () => {
    setShowRemoveConfirm(true);
  };

  const handleConfirmRemove = () => {
    setShowRemoveConfirm(false);
    if (onRemove) onRemove();
  };

  const handleCancelRemove = () => {
    setShowRemoveConfirm(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1rem 0' }}>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
        <div style={{ fontSize: '1.75rem', width: '48px', height: '48px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
        
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '1.1rem' }}>{title}</div>
            {statusState === 'NOT_UPLOADED' && (
              <span style={{ fontSize: '0.8rem', backgroundColor: 'var(--bg-secondary)', padding: '0.2rem 0.5rem', borderRadius: '4px', color: 'var(--text-secondary)' }}>Required</span>
            )}
          </div>
          
          {/* Status Display */}
          {statusState === 'UPLOADED' && (
            <div style={{ fontSize: '0.9rem', color: 'var(--success)', marginTop: '0.25rem', fontWeight: 500 }}>
              ✓ Uploaded
              {filename && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>📄 {filename}</div>}
            </div>
          )}
          {statusState === 'UNDER_REVIEW' && (
            <div style={{ fontSize: '0.9rem', color: 'var(--warning)', marginTop: '0.25rem', fontWeight: 500 }}>
              ⏳ Under Review
              {filename && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>📄 {filename}</div>}
              <p style={{ color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>Your document is being reviewed.</p>
            </div>
          )}
          {statusState === 'VERIFIED' && (
            <div style={{ fontSize: '0.9rem', color: 'var(--success)', marginTop: '0.25rem', fontWeight: 500 }}>
              ✓ Verified
              {filename && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>📄 {filename}</div>}
              <p style={{ color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>Your document has been verified.</p>
            </div>
          )}
          {statusState === 'REJECTED' && (
            <div style={{ fontSize: '0.9rem', color: 'var(--error)', marginTop: '0.25rem', fontWeight: 500 }}>
              ✕ Document Rejected
              {filename && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>📄 {filename}</div>}
              <p style={{ color: 'var(--text-secondary)', fontWeight: 400, marginTop: '0.25rem' }}>Reason: {rejectionReason || 'Verification failed. Please ensure the document is clear.'}</p>
            </div>
          )}
          {statusState === 'NOT_UPLOADED' && (
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Not uploaded
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
            
            {/* NOT_UPLOADED State */}
            {statusState === 'NOT_UPLOADED' && (
              <div style={{ width: '100%' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                  Accepted formats: JPG, JPEG, PNG, PDF
                </p>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <label 
                    className="btn btn-secondary" 
                    style={{ 
                      cursor: isUploading ? 'wait' : 'pointer', 
                      width: '100%', 
                      textAlign: 'center', 
                      padding: '0.75rem', 
                      border: '1px dashed var(--border)',
                      backgroundColor: 'var(--bg-secondary)',
                      display: 'block'
                    }}
                  >
                    {isUploading ? (
                      <span style={{ color: 'var(--primary)' }}>Uploading...</span>
                    ) : (
                      <span style={{ color: 'var(--text-primary)' }}>Upload Document</span>
                    )}
                    <input type="file" accept=".jpg,.jpeg,.png,.pdf" style={{ display: 'none' }} onChange={(e) => onFileChange(e, id)} disabled={isUploading} />
                  </label>
                  
                  {/* DigiLocker Placeholder */}
                  {id !== 'INCOME_PROOF' && (
                    <button 
                      type="button"
                      disabled
                      className="btn"
                      style={{ 
                        width: '100%', 
                        padding: '0.75rem', 
                        backgroundColor: 'var(--bg-secondary)',
                        color: 'var(--text-tertiary)',
                        border: '1px solid transparent',
                        cursor: 'not-allowed',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      🔐 Fetch from DigiLocker · Coming Soon
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* View Button */}
            {['UPLOADED', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED'].includes(statusState) && onView && (
              <button type="button" className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }} onClick={onView}>
                View
              </button>
            )}

            {/* Re-upload Button */}
            {['UPLOADED', 'UNDER_REVIEW', 'REJECTED'].includes(statusState) && (
              <label 
                className="btn btn-secondary" 
                style={{ 
                  cursor: isUploading ? 'wait' : 'pointer', 
                  padding: '0.4rem 0.75rem', 
                  fontSize: '0.85rem',
                  display: 'inline-block',
                  margin: 0
                }}
              >
                {isUploading ? 'Uploading...' : 'Modify'}
                <input type="file" accept=".jpg,.jpeg,.png,.pdf" style={{ display: 'none' }} onChange={(e) => onFileChange(e, id)} disabled={isUploading} />
              </label>
            )}

            {/* DigiLocker Button (Active) */}
            {['UPLOADED', 'UNDER_REVIEW', 'REJECTED'].includes(statusState) && id !== 'INCOME_PROOF' && onDigilockerVerify && (
              <button 
                type="button"
                onClick={onDigilockerVerify}
                className="btn btn-secondary"
                style={{ 
                  padding: '0.4rem 0.75rem', 
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                🔐 Verify with DigiLocker
              </button>
            )}

            {/* Remove Button */}
            {['UPLOADED', 'UNDER_REVIEW', 'REJECTED'].includes(statusState) && onRemove && (
              <button type="button" className="btn btn-secondary" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', color: 'var(--error)' }} onClick={handleRemoveClick}>
                Remove
              </button>
            )}
          </div>

          {/* Remove Confirmation */}
          {showRemoveConfirm && (
            <div style={{ marginTop: '1rem', padding: '1rem', backgroundColor: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Remove this document?</div>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Are you sure you want to remove your uploaded {title}?
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button type="button" className="btn btn-secondary" onClick={handleCancelRemove} style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }}>Cancel</button>
                <button type="button" className="btn btn-primary" onClick={handleConfirmRemove} style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem', backgroundColor: 'var(--error)' }}>Remove Document</button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
