import { useSQLiteContext } from 'expo-sqlite';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  loadAppData,
  loadSettings,
  saveSettings,
  type AppData,
} from '../db/repo';
import { renderMessage, type MessageSegment } from '../grammar';
import { LANGUAGES } from '../i18n/languages';
import { STRINGS, type Strings } from '../i18n/strings';
import { speakSegments, stopSpeaking } from '../speech/tts';
import type { Concept, MessageToken, Settings } from '../types';

interface AppState {
  data: AppData | null;
  settings: Settings;
  strings: Strings;
  rtl: boolean;
  /** Board currently shown and the trail of folders opened to get there. */
  boardId: string;
  boardTrail: string[];
  openBoard: (id: string) => void;
  goBack: () => void;
  goHome: () => void;

  message: MessageToken[];
  segments: MessageSegment[];
  addToMessage: (concept: Concept) => void;
  replaceMessage: (tokens: MessageToken[]) => void;
  deleteLast: () => void;
  clearMessage: () => void;
  speakMessage: () => void;

  editMode: boolean;
  setEditMode: (on: boolean) => void;
  /** True between a correct PIN and closing settings / finishing editing. */
  unlocked: boolean;
  setUnlocked: (on: boolean) => void;

  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  reload: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [data, setData] = useState<AppData | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [boardTrail, setBoardTrail] = useState<string[]>(['home']);
  const [message, setMessage] = useState<MessageToken[]>([]);
  const [editMode, setEditModeState] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const keyCounter = useRef(0);

  const reload = useCallback(async () => {
    const [d, s] = await Promise.all([loadAppData(db), loadSettings(db)]);
    setData(d);
    setSettings(s);
  }, [db]);

  useEffect(() => {
    let alive = true;
    Promise.all([loadAppData(db), loadSettings(db)]).then(([d, s]) => {
      if (!alive) return;
      setData(d);
      setSettings(s);
    });
    return () => {
      alive = false;
    };
  }, [db]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
      await saveSettings(db, patch);
    },
    [db],
  );

  const ctx = useMemo(
    () => ({
      speakerGender: settings.speakerGender,
      listenerGender: settings.listenerGender,
      plain: !settings.grammarHelp,
    }),
    [settings.speakerGender, settings.listenerGender, settings.grammarHelp],
  );

  const segments = useMemo(
    () => (data ? renderMessage(message, data.concepts, ctx) : []),
    [data, message, ctx],
  );

  const addToMessage = useCallback(
    (concept: Concept) => {
      const lang = settings.language;
      if (!concept.words[lang]) return;
      keyCounter.current += 1;
      const token: MessageToken = { key: `t${keyCounter.current}`, conceptId: concept.id, lang };
      setMessage((prev) => [...prev, token]);
      if (settings.speakEachWord && data) {
        speakSegments(renderMessage([token], data.concepts, ctx), settings.speechRate);
      }
    },
    [settings.language, settings.speakEachWord, settings.speechRate, data, ctx],
  );

  const speakMessage = useCallback(() => {
    if (segments.length > 0) speakSegments(segments, settings.speechRate);
  }, [segments, settings.speechRate]);

  const value: AppState = {
    data,
    settings,
    strings: STRINGS[settings.language],
    rtl: LANGUAGES[settings.language].rtl,
    boardId: boardTrail[boardTrail.length - 1],
    boardTrail,
    openBoard: (id) => setBoardTrail((t) => [...t, id]),
    goBack: () => setBoardTrail((t) => (t.length > 1 ? t.slice(0, -1) : t)),
    goHome: () => setBoardTrail(['home']),
    message,
    segments,
    addToMessage,
    replaceMessage: setMessage,
    deleteLast: () => setMessage((m) => m.slice(0, -1)),
    clearMessage: () => {
      stopSpeaking();
      setMessage([]);
    },
    speakMessage,
    editMode,
    setEditMode: (on) => {
      setEditModeState(on);
      if (!on) setUnlocked(false);
    },
    unlocked,
    setUnlocked,
    updateSettings,
    reload,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside AppProvider');
  return v;
}
