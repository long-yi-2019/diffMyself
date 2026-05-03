import { useState, useRef, useCallback } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { InputBar } from './components/layout/InputBar';
import { Timeline } from './components/timeline/Timeline';
import { DetailPanel } from './components/detail/DetailPanel';
import { CameraCapture } from './components/input/CameraCapture';
import { PhaseDialog } from './components/detail/PhaseDialog';
import { ExportImport } from './components/settings/ExportImport';
import { BioGenerator } from './components/bio/BioGenerator';
import { useAutoSave } from './hooks/useAutoSave';
import { useDarkMode } from './hooks/useDarkMode';
import { useChangelog } from './hooks/useChangelog';
import { addRecord, toggleStar, getLatestRecord } from './db/records';
import { detectLifeEvent } from './utils/phaseDetection';
import type { CapsuleRecord } from './types';

const TEMPLATE_QUESTIONS_URL = '/template-questions.json';

interface TemplateQuestion {
  id: string;
  text: string;
  category: string;
}

function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prefillValue, setPrefillValue] = useState<string | undefined>(undefined);
  const [showCamera, setShowCamera] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBio, setShowBio] = useState(false);
  const [phaseEvent, setPhaseEvent] = useState<{ label: string; record: CapsuleRecord } | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { save, saveImmediate } = useAutoSave();
  const { dark, toggle: toggleDark } = useDarkMode();
  const { generating, canGenerate, generate } = useChangelog();

  const handleToggleStar = async (id: string) => {
    await toggleStar(id);
  };

  // Wrapper that checks for life events after saving
  const saveWithDetection = useCallback(async (value: string) => {
    await save(value);
    const label = detectLifeEvent(value);
    if (label) {
      const latest = await getLatestRecord();
      if (latest && latest.content === value.trim()) {
        setPhaseEvent({ label, record: latest });
      }
    }
  }, [save]);

  const saveImmediateWithDetection = useCallback(async (value: string) => {
    await saveImmediate(value);
    const label = detectLifeEvent(value);
    if (label) {
      const latest = await getLatestRecord();
      if (latest && latest.content === value.trim()) {
        setPhaseEvent({ label, record: latest });
      }
    }
  }, [saveImmediate]);

  const handlePhotoCapture = async (blobId: string) => {
    await addRecord({ type: 'photo', mediaBlobId: blobId });
  };

  const handleAudioRecorded = async (blobId: string) => {
    await addRecord({ type: 'audio', mediaBlobId: blobId });
  };

  const handleBeacon = async () => {
    if (!navigator.geolocation) {
      await addRecord({ type: 'beacon', content: 'Beacon (location unavailable)' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await addRecord({
          type: 'beacon',
          location: {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
          },
        });
      },
      async () => {
        await addRecord({ type: 'beacon', content: 'Beacon (location denied)' });
      }
    );
  };

  const handleRandomPrompt = useCallback(async () => {
    try {
      const res = await fetch(TEMPLATE_QUESTIONS_URL);
      const questions: TemplateQuestion[] = await res.json();
      if (questions.length > 0) {
        const q = questions[Math.floor(Math.random() * questions.length)];
        setPrefillValue(q.text);
      }
    } catch {
      // Silently fail
    }
  }, []);

  return (
    <>
      <TitleBar
        dark={dark}
        onToggleDark={toggleDark}
        onNewRecord={() => {
          inputRef.current?.focus();
          setPrefillValue('');
        }}
        canGenerateChangelog={canGenerate}
        generatingChangelog={generating}
        onGenerateChangelog={generate}
        onOpenSettings={() => setShowSettings(true)}
        onOpenBio={() => setShowBio(true)}
      />
      <div className="flex flex-1 overflow-hidden bg-white dark:bg-gray-900">
        <Timeline
          selectedId={selectedId}
          onSelect={setSelectedId}
          onToggleStar={handleToggleStar}
        />
        <DetailPanel
          selectedId={selectedId}
          onToggleStar={handleToggleStar}
          onSelectRecord={setSelectedId}
        />
      </div>
      <InputBar
        inputRef={inputRef}
        prefillValue={prefillValue}
        onSave={saveWithDetection}
        onSaveImmediate={saveImmediateWithDetection}
        onRandomPrompt={handleRandomPrompt}
        onOpenCamera={() => setShowCamera(true)}
        onBeacon={handleBeacon}
        onAudioRecorded={handleAudioRecorded}
      />
      <CameraCapture
        isOpen={showCamera}
        onClose={() => setShowCamera(false)}
        onCapture={handlePhotoCapture}
      />
      {phaseEvent && (
        <PhaseDialog
          isOpen={!!phaseEvent}
          onClose={() => setPhaseEvent(null)}
          eventLabel={phaseEvent.label}
          record={phaseEvent.record}
        />
      )}
      <ExportImport isOpen={showSettings} onClose={() => setShowSettings(false)} />
      <BioGenerator isOpen={showBio} onClose={() => setShowBio(false)} />
    </>
  );
}

export default App;
