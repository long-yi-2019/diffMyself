import { useMediaRecorder } from '../../hooks/useMediaRecorder';
import { Mic, Square } from 'lucide-react';
import { useI18n } from '../../i18n';

interface AudioCaptureProps {
  onStop: (blobId: string) => void;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AudioCapture({ onStop }: AudioCaptureProps) {
  const { recording, duration, startRecording, stopRecording } = useMediaRecorder();
  const { t } = useI18n();

  const handleStop = async () => {
    const result = await stopRecording();
    if (result) {
      onStop(result.blobId);
    }
  };

  if (!recording) {
    return (
      <button
        onClick={startRecording}
        className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        title={t('startRecording')}
      >
        <Mic size={18} />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 px-3 py-2 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
      <div className="flex items-center gap-1.5">
        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-sm font-mono text-red-600 dark:text-red-400">
          {formatDuration(duration)}
        </span>
      </div>
      <span className="text-xs text-red-400">/ 30s</span>
      <button
        onClick={handleStop}
        className="ml-auto flex items-center gap-1.5 px-3 py-1 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors"
      >
        <Square size={12} />
        {t('stop')}
      </button>
    </div>
  );
}
