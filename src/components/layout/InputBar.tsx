import { useState, useEffect } from 'react';
import { Camera, MapPin, Shuffle } from 'lucide-react';
import { AudioCapture } from '../input/AudioCapture';
import { useI18n } from '../../i18n';

interface InputBarProps {
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  prefillValue?: string;
  onSave: (value: string) => void;
  onSaveImmediate: (value: string) => void;
  onRandomPrompt: () => void;
  onOpenCamera: () => void;
  onBeacon: () => void;
  onAudioRecorded: (blobId: string) => void;
  isMobile?: boolean;
}

export function InputBar({
  inputRef,
  prefillValue,
  onSave,
  onSaveImmediate,
  onRandomPrompt,
  onOpenCamera,
  onBeacon,
  onAudioRecorded,
  isMobile,
}: InputBarProps) {
  const [value, setValue] = useState('');
  const { t } = useI18n();

  useEffect(() => {
    if (prefillValue !== undefined) {
      queueMicrotask(() => {
        setValue(prefillValue);
        inputRef.current?.focus();
      });
    }
  }, [prefillValue, inputRef]);

  const handleBlur = () => {
    if (value.trim()) {
      onSave(value);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) {
        onSaveImmediate(value);
        setValue('');
      }
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-3 pb-safe">
      <div className={`${isMobile ? '' : 'max-w-5xl mx-auto'} flex items-end gap-2`}>
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder={t('placeholder')}
          className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-colors"
        />
        <div className="flex gap-1 pb-1">
          <button
            onClick={onOpenCamera}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title={t('takePhoto')}
          >
            <Camera size={18} />
          </button>
          <AudioCapture onStop={onAudioRecorded} />
          <button
            onClick={onBeacon}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title="Beacon"
          >
            <MapPin size={18} />
          </button>
          <button
            onClick={onRandomPrompt}
            className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            title={t('randomPrompt')}
          >
            <Shuffle size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
