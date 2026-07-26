import { useState, useRef, useCallback } from 'react';
import { TitleBar } from './components/layout/TitleBar';
import { InputBar } from './components/layout/InputBar';
import { Timeline } from './components/timeline/Timeline';
import { DetailPanel } from './components/detail/DetailPanel';
import { CameraCapture } from './components/input/CameraCapture';
import { PhaseDialog } from './components/detail/PhaseDialog';
import { ExportImport } from './components/settings/ExportImport';
import { PasswordGate } from './components/settings/PasswordGate';
import { BioGenerator } from './components/bio/BioGenerator';
import { useAutoSave } from './hooks/useAutoSave';
import { useDarkMode } from './hooks/useDarkMode';
import { useChangelog } from './hooks/useChangelog';
import { useIsMobile } from './hooks/useIsMobile';
import { useI18n } from './i18n';
import { addRecord, toggleStar, getLatestRecord } from './db/records';
import { detectLifeEvent } from './utils/phaseDetection';
import { fallbackTemplateQuestions } from './data/templateQuestions';
import { isVaultUnlocked } from './utils/crypto';
import type { CapsuleRecord, TemplateQuestion } from './types';

const TEMPLATE_QUESTIONS_URL = '/template-questions.json';

function App() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prefillValue, setPrefillValue] = useState<string | undefined>(undefined);
  const [showCamera, setShowCamera] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBio, setShowBio] = useState(false);
  const [vaultUnlocked, setVaultUnlocked] = useState(isVaultUnlocked());
  const [phaseEvent, setPhaseEvent] = useState<{ label: string; record: CapsuleRecord } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { save, saveImmediate } = useAutoSave();
  const { dark, toggle: toggleDark } = useDarkMode();
  const { generating, canGenerate, generate } = useChangelog();
  const isMobile = useIsMobile();
  const { t } = useI18n();

  const handleToggleStar = async (id: string) => {
    await toggleStar(id);
  };

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    if (isMobile) setSidebarOpen(false);
  }, [isMobile]);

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
    let questions: TemplateQuestion[] = fallbackTemplateQuestions;

    try {
      const res = await fetch(TEMPLATE_QUESTIONS_URL);
      if (res.ok) {
        const remoteQuestions: TemplateQuestion[] = await res.json();
        if (remoteQuestions.length > 0) {
          questions = remoteQuestions;
        }
      }
    } catch {
      // The bundled fallback keeps this action usable when the PWA is offline.
    }

    if (questions.length > 0) {
      const q = questions[Math.floor(Math.random() * questions.length)];
      setPrefillValue(q.text);
    }
  }, []);

  const timelineContent = (
    <Timeline
      selectedId={selectedId}
      onSelect={handleSelect}
      onToggleStar={handleToggleStar}
    />
  );

  if (!vaultUnlocked) {
    return <PasswordGate onUnlock={() => setVaultUnlocked(true)} />;
  }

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
        isMobile={isMobile}
        onOpenSidebar={() => setSidebarOpen(true)}
      />

      {isMobile ? (
        <>
          {/* Mobile: full-width detail, sidebar as drawer overlay */}
          <div className="flex-1 overflow-hidden bg-white dark:bg-gray-900">
            <DetailPanel
              selectedId={selectedId}
              onToggleStar={handleToggleStar}
              onSelectRecord={handleSelect}
            />
          </div>

          {/* Drawer overlay */}
          {sidebarOpen && (
            <div className="fixed inset-0 z-40 flex">
              <div
                className="absolute inset-0 bg-black/40"
                onClick={() => setSidebarOpen(false)}
              />
              <div className="relative w-[80vw] max-w-[320px] h-full bg-white dark:bg-gray-900 shadow-xl flex flex-col">
                <div className="h-12 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 shrink-0">
                  <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {t('appTitle')}
                  </h2>
                </div>
                <div className="flex-1 overflow-hidden">
                  {timelineContent}
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Desktop: side-by-side layout */
        <div className="flex flex-1 overflow-hidden bg-white dark:bg-gray-900">
          <div className="w-80 shrink-0 bg-gray-50/80 dark:bg-gray-950">
            {timelineContent}
          </div>
          <DetailPanel
            selectedId={selectedId}
            onToggleStar={handleToggleStar}
            onSelectRecord={setSelectedId}
          />
        </div>
      )}

      <InputBar
        inputRef={inputRef}
        prefillValue={prefillValue}
        onSave={saveWithDetection}
        onSaveImmediate={saveImmediateWithDetection}
        onRandomPrompt={handleRandomPrompt}
        onOpenCamera={() => setShowCamera(true)}
        onBeacon={handleBeacon}
        onAudioRecorded={handleAudioRecorded}
        isMobile={isMobile}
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
