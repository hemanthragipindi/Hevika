import { Camera } from 'lucide-react';
import React, { useRef, useState, useCallback, useEffect } from 'react';

interface SelfieCaptureProps {
  onCapture: (file: File) => void;
  isUploading?: boolean;
}

export const SelfieCapture: React.FC<SelfieCaptureProps> = ({ onCapture, isUploading = false }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraStarting, setIsCameraStarting] = useState(true);

  // Initialize camera
  const startCamera = useCallback(async () => {
    try {
      setIsCameraStarting(true);
      setError(null);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      setStream(mediaStream);
      streamRef.current = mediaStream;
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setError('Unable to access camera. Please ensure you have granted camera permissions.');
    } finally {
      setIsCameraStarting(false);
    }
  }, []);

  // Clean up camera on unmount
  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop current stream (used when capturing or retaking)
  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (stream) {
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Set canvas size to video resolution
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const context = canvas.getContext('2d');
      if (context) {
        // Draw the video frame to the canvas
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Convert to data URL (JPEG)
        const imageUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(imageUrl);
        
        // Stop the camera since we got the photo
        stopStream();
      }
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    startCamera();
  };

  const handleConfirm = () => {
    if (capturedImage) {
      // Convert Data URL to File object
      fetch(capturedImage)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File([blob], 'selfie.jpg', { type: 'image/jpeg' });
          onCapture(file);
        });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: '400px', margin: '0 auto' }}>
      <div 
        style={{
          width: '100%',
          aspectRatio: '3/4',
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '16px',
          overflow: 'hidden',
          position: 'relative',
          boxShadow: 'var(--shadow-inset)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}
      >
        {error ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--error)' }}>
            <p>{error}</p>
            <button className="btn btn-secondary" onClick={startCamera}>Try Again</button>
          </div>
        ) : capturedImage ? (
          <img src={capturedImage} alt="Selfie preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <>
            {isCameraStarting && <div style={{ position: 'absolute', color: 'var(--text-secondary)', zIndex: 10 }}>Starting camera...</div>}
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              style={{ 
                width: '100%', 
                height: '100%', 
                objectFit: 'cover', 
                transform: 'scaleX(-1)',
                opacity: isCameraStarting ? 0 : 1
              }} 
            />
          </>
        )}
        
        {/* Hidden canvas for taking the photo */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>

      <div style={{ marginTop: '1.5rem', width: '100%', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
        {capturedImage ? (
          <>
            <button 
              type="button" 
              className="btn btn-secondary" 
              onClick={handleRetake}
              disabled={isUploading}
              style={{ flex: 1, padding: '0.75rem' }}
            >
              Retake
            </button>
            <button 
              type="button" 
              className="btn btn-primary" 
              onClick={handleConfirm}
              disabled={isUploading}
              style={{ flex: 1, padding: '0.75rem' }}
            >
              {isUploading ? 'Uploading...' : 'Confirm Photo'}
            </button>
          </>
        ) : (
          <button 
            type="button" 
            className="btn btn-primary" 
            onClick={handleCapture}
            disabled={!stream || isCameraStarting || !!error}
            style={{ width: '100%', padding: '1rem', borderRadius: '50px' }}
          >
            <Camera size={18} aria-hidden="true" /> Take Photo
          </button>
        )}
      </div>
    </div>
  );
};
