import { useState, useRef, useCallback } from 'react';
import { addBlob } from '../db/blobs';

export function useMediaRecorder() {
  const [recording, setRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startRecording = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    streamRef.current = stream;
    chunksRef.current = [];

    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.start();
    setRecording(true);
    setDuration(0);

    // Timer
    const start = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      setDuration(elapsed);
      // Auto-stop at 30 seconds
      if (elapsed >= 30) {
        recorderRef.current?.stop();
      }
    }, 500);
  }, []);

  const stopRecording = useCallback(async (): Promise<{ blobId: string } | null> => {
    if (timerRef.current) clearInterval(timerRef.current);
    const recorder = recorderRef.current;
    if (!recorder) return null;

    return new Promise((resolve) => {
      recorder.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setRecording(false);

        if (chunksRef.current.length === 0) {
          resolve(null);
          return;
        }

        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const blobId = await addBlob('audio/webm', blob);
        resolve({ blobId });
      };
      recorder.stop();
    });
  }, []);

  return { recording, duration, startRecording, stopRecording };
}
