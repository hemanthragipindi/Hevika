import React, { useState, useEffect } from 'react';
import { documentsService } from '../../documents/services';

interface DocumentPreviewModalProps {
  documentId: string;
  title: string;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ documentId, title, onClose }) => {
  const [viewUrl, setViewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUrl = async () => {
      try {
        const result = await documentsService.getViewUrl(documentId);
        setViewUrl(result.url);
        setMimeType(result.mime_type);
      } catch (err: any) {
        setError(err?.message || 'Failed to load document preview.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchUrl();
  }, [documentId]);

  // Handle escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Determine if PDF
  const isPdf = mimeType === 'application/pdf' || viewUrl?.toLowerCase()?.includes('.pdf') || viewUrl?.includes('response-content-type=application%2Fpdf');

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.85)',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      padding: '2rem'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', maxWidth: '800px', width: '100%', margin: '0 auto' }}>
        <h3 style={{ color: 'white', margin: 0 }}>{title}</h3>
        <button 
          onClick={onClose}
          style={{ 
            background: 'none', border: 'none', color: 'white', fontSize: '2rem', cursor: 'pointer', padding: '0.5rem' 
          }}
        >
          &times;
        </button>
      </div>

      <div style={{ flex: 1, backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', position: 'relative', maxWidth: '800px', width: '100%', margin: '0 auto' }}>
        {isLoading && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Loading preview...</span>
          </div>
        )}
        
        {error && (
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
            <div style={{ color: 'var(--error)', marginBottom: '1rem' }}>{error}</div>
            <button className="btn btn-secondary" onClick={onClose}>Close</button>
          </div>
        )}

        {viewUrl && !isPdf && (
          <img 
            src={viewUrl} 
            alt={title} 
            style={{ width: '100%', height: '100%', objectFit: 'contain', backgroundColor: '#f0f0f0' }} 
          />
        )}

        {viewUrl && isPdf && (
          <iframe 
            src={viewUrl} 
            title={title}
            style={{ width: '100%', height: '100%', border: 'none' }} 
          />
        )}
      </div>
    </div>
  );
};
