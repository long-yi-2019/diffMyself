import { useEffect, useRef } from 'react';
import { Modal } from '../common/Modal';
import { useCamera } from '../../hooks/useCamera';
import { Camera, X } from 'lucide-react';
import { useI18n } from '../../i18n';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (blobId: string) => void;
}

export function CameraCapture({ isOpen, onClose, onCapture }: CameraCaptureProps) {
  const { stream, videoRef, startCamera, capturePhoto, stopCamera } = useCamera();
  const startedRef = useRef(false);
  const { t } = useI18n();

  useEffect(() => {
    if (isOpen && !startedRef.current) {
      startedRef.current = true;
      startCamera().catch(() => {
        startedRef.current = false;
        onClose();
      });
    }
    if (!isOpen && startedRef.current) {
      stopCamera();
      startedRef.current = false;
    }
  }, [isOpen, startCamera, stopCamera, onClose]);

  const handleCapture = async () => {
    const result = await capturePhoto();
    if (result) {
      stopCamera();
      startedRef.current = false;
      onCapture(result.blobId);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={() => { stopCamera(); startedRef.current = false; onClose(); }}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{t('takePhotoTitle')}</h2>
          <button onClick={() => { stopCamera(); startedRef.current = false; onClose(); }} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>
        <div className="relative bg-black rounded-lg overflow-hidden aspect-[4/3]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!stream && (
            <div className="absolute inset-0 flex items-center justify-center text-white text-sm">
              {t('startingCamera')}
            </div>
          )}
        </div>
        <div className="flex justify-center">
          <button
            onClick={handleCapture}
            disabled={!stream}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 transition-colors"
          >
            <Camera size={18} />
            {t('capture')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
