import React from 'react';
import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';

export const ErrorBoundary: React.FC = () => {
  const error = useRouteError();
  
  let errorMessage = "An unexpected error occurred.";
  let errorDetails = "";

  if (isRouteErrorResponse(error)) {
    errorMessage = error.statusText;
    errorDetails = error.data?.message || `Status Code: ${error.status}`;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorDetails = error.stack || "";
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '24px',
      background: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      textAlign: 'center'
    }}>
      <div className="card" style={{ maxWidth: '600px', width: '100%', padding: '32px' }}>
        <h1 style={{ color: 'var(--error)', marginBottom: '16px' }}>Oops! Something went wrong.</h1>
        <p style={{ marginBottom: '24px', fontSize: '1.1rem' }}>
          {errorMessage}
        </p>
        
        {errorDetails && (
          <div style={{
            background: 'var(--bg-secondary)',
            padding: '16px',
            borderRadius: '8px',
            overflowX: 'auto',
            textAlign: 'left',
            marginBottom: '24px',
            fontSize: '0.85rem',
            fontFamily: 'monospace',
            color: 'var(--text-secondary)'
          }}>
            <pre style={{ margin: 0 }}>{errorDetails}</pre>
          </div>
        )}
        
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <button 
            className="btn btn-secondary"
            onClick={() => window.location.reload()}
          >
            Refresh Page
          </button>
          <Link to="/" className="btn btn-primary">
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};
