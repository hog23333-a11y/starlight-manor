import React, { useEffect, useState } from 'react';
import defaultCharacters from '../data/characters.default.json';
import defaultSettings from '../data/settings.default.json';
import { soundEngine } from './audio/soundEngine';
import { DialogueModal } from './components/DialogueModal';
import { HudOverlay } from './components/HudOverlay';
import { PhaserCanvas } from './components/PhaserCanvas';
import { RosterModal } from './components/RosterModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { EventBus } from './game/EventBus';
import { manorBridge } from './services/bridge';
import type {
  CharactersData,
  GameSettings,
  GirlProfile,
  MinimapSnapshot,
  TimeOfDay
} from './types/game';

export const App: React.FC = () => {
  const [loaded, setLoaded] = useState(false);
  const [screen, setScreen] = useState<'title' | 'game'>('title');
  const [settings, setSettings] = useState<GameSettings>(defaultSettings as GameSettings);
  const [characters, setCharacters] = useState<CharactersData>(
    defaultCharacters as CharactersData
  );

  const [currentRoom, setCurrentRoom] = useState({
    roomId: 'living_room',
    name: '阳光客厅',
    subtitle: '壁炉暖火、大沙发与玄关大厅'
  });
  const [nearbyGirl, setNearbyGirl] = useState<GirlProfile | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const [dialogueState, setDialogueState] = useState<{
    girl: GirlProfile;
    roomId: string;
  } | null>(null);

  const [settingsModal, setSettingsModal] = useState<{
    open: boolean;
    tab: 'ai' | 'girls' | 'world';
    girlId?: string;
  }>({ open: false, tab: 'ai' });

  const [rosterOpen, setRosterOpen] = useState(false);

  useEffect(() => {
    Promise.all([manorBridge.getSettings(), manorBridge.getCharacters()])
      .then(([s, c]) => {
        setSettings(s);
        setCharacters(c);
        soundEngine.updateSettings(s.audio);
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    const anyModal = Boolean(dialogueState || settingsModal.open || rosterOpen);
    EventBus.emit('game:pause-input', anyModal);
  }, [dialogueState, settingsModal.open, rosterOpen]);

  useEffect(() => {
    const unsubs = [
      EventBus.on('room:changed', (r) => setCurrentRoom(r)),
      EventBus.on('nearby:changed', ({ girl }) => setNearbyGirl(girl)),
      EventBus.on('minimap:update', (snap) => setMinimap(snap)),
      EventBus.on('dialogue:request-open', ({ girl, roomId }) => {
        setDialogueState({ girl, roomId });
      }),
      EventBus.on('toast:show', (text) => {
        setToastText(text);
        setTimeout(() => setToastText((cur) => (cur === text ? null : cur)), 2800);
      })
    ];
    return () => {
      for (const u of unsubs) u();
    };
  }, []);

  // Global keyboard shortcuts inside game view when no modal is open
  useEffect(() => {
    if (screen !== 'game') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (dialogueState || settingsModal.open || rosterOpen) return;
      if (e.key === 'Escape') {
        setSettingsModal({ open: true, tab: 'ai' });
      } else if (e.key === 'm' || e.key === 'M') {
        setRosterOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, dialogueState, settingsModal.open, rosterOpen]);

  const handleSaveSettings = (next: GameSettings) => {
    setSettings(next);
    EventBus.emit('settings:updated', next);
  };

  const handleSaveCharacters = (next: CharactersData) => {
    setCharacters(next);
    EventBus.emit('characters:updated', next);
    if (dialogueState) {
      const updated = next.girls.find((g) => g.id === dialogueState.girl.id);
      if (updated) {
        setDialogueState({ ...dialogueState, girl: updated });
      }
    }
  };

  const handleToggleTime = async (tod: TimeOfDay) => {
    const next = { ...settings, timeOfDay: tod };
    setSettings(next);
    EventBus.emit('time:changed', tod);
    await manorBridge.saveSettings(next);
  };

  const handleToggleBgm = async () => {
    const next = {
      ...settings,
      audio: { ...settings.audio, bgmEnabled: !settings.audio.bgmEnabled }
    };
    setSettings(next);
    soundEngine.updateSettings(next.audio);
    await manorBridge.saveSettings(next);
  };

  const closeDialogue = () => {
    if (!dialogueState) return;
    const id = dialogueState.girl.id;
    setDialogueState(null);
    EventBus.emit('dialogue:closed', { girlId: id });
  };

  if (!loaded) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#2B211A',
          color: '#FDF6E9',
          fontSize: '18px',
          fontWeight: 700
        }}
      >
        正在推开星屿大宅的大门…
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {screen === 'title' ? (
        <TitleScreen
          characters={characters}
          settings={settings}
          onStartGame={() => setScreen('game')}
          onOpenSettings={() => setSettingsModal({ open: true, tab: 'ai' })}
        />
      ) : (
        <>
          <PhaserCanvas characters={characters} settings={settings} />
          <HudOverlay
            currentRoom={currentRoom}
            nearbyGirl={nearbyGirl}
            minimap={minimap}
            settings={settings}
            toastText={toastText}
            onOpenSettings={() => setSettingsModal({ open: true, tab: 'ai' })}
            onOpenRoster={() => setRosterOpen(true)}
            onBackTitle={() => setScreen('title')}
            onToggleTime={handleToggleTime}
            onToggleBgm={handleToggleBgm}
            onStartTalkNearby={() => {
              EventBus.emit('dialogue:trigger-nearby', undefined);
            }}
          />
        </>
      )}

      {dialogueState && (
        <DialogueModal
          girl={dialogueState.girl}
          roomId={dialogueState.roomId}
          settings={settings}
          onClose={closeDialogue}
          onEditGirl={(girlId) => {
            closeDialogue();
            setSettingsModal({ open: true, tab: 'girls', girlId });
          }}
        />
      )}

      {rosterOpen && (
        <RosterModal
          girls={characters.girls}
          minimap={minimap}
          onClose={() => setRosterOpen(false)}
          onTeleportToGirl={(girlId) => {
            setRosterOpen(false);
            EventBus.emit('player:teleport-to-girl', { girlId });
          }}
          onEditGirl={(girlId) => {
            setRosterOpen(false);
            setSettingsModal({ open: true, tab: 'girls', girlId });
          }}
        />
      )}

      {settingsModal.open && (
        <SettingsModal
          settings={settings}
          characters={characters}
          initialTab={settingsModal.tab}
          initialGirlId={settingsModal.girlId}
          onClose={() => setSettingsModal({ open: false, tab: 'ai' })}
          onSettingsSaved={handleSaveSettings}
          onCharactersSaved={handleSaveCharacters}
        />
      )}
    </div>
  );
};
