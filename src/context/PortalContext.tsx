import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialPortalState, THEME_PALETTES } from '../data/seedData';
import type { Lang, PaletteKey, PortalState, StageLiveState } from '../types';

const STAGE_CHANNEL_NAME = 'dec12_stage_sync';
const LANG_STORAGE_KEY = 'dec12_lang';

interface PortalContextValue {
  state: PortalState;
  lang: Lang;
  isRtl: boolean;
  loading: boolean;
  setLang: (lang: Lang) => void;
  setPalette: (palette: PaletteKey) => void;
  updatePortalState: (updater: (prev: PortalState) => PortalState) => Promise<void>;
  sendStageCommand: (patch: Partial<StageLiveState>) => Promise<void>;
  resetPortalState: () => Promise<void>;
  restoreSnapshot: (snapshot: PortalState) => Promise<boolean>;
  refreshFromServer: () => Promise<void>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortalState>(() => createInitialPortalState());
  const [loading, setLoading] = useState<boolean>(true);
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      const qLang = qs.get('lang');
      if (qLang === 'ar' || qLang === 'en') return qLang;
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (stored === 'ar' || stored === 'en') return stored;
    }
    return 'ar';
  });

  const channelRef = useRef<BroadcastChannel | null>(null);

  const setLang = useCallback((nextLang: Lang) => {
    setLangState(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Apply lang, dir, and active palette to document root
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const activePalette = state.settings.active_palette || 'monolith_gold';
  useEffect(() => {
    const html = document.documentElement;
    const paletteInfo = THEME_PALETTES.find((p) => p.key === activePalette);
    html.setAttribute('data-palette', activePalette);
    html.setAttribute('data-theme', paletteInfo?.mode === 'light' ? 'light' : 'dark');
  }, [activePalette]);

  const refreshFromServer = useCallback(async () => {
    try {
      const res = await fetch('/api/portal/state');
      if (!res.ok) return;
      const json = (await res.json()) as { ok?: boolean; state?: PortalState };
      if (json.ok && json.state) {
        setState(json.state);
      }
    } catch {
      // Keep local seed if offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshFromServer();
  }, [refreshFromServer]);

  // Triple-redundant real-time stage sync: BroadcastChannel + SSE + polling fallback
  useEffect(() => {
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel(STAGE_CHANNEL_NAME);
        channelRef.current = bc;
        bc.onmessage = (ev: MessageEvent) => {
          const msg = ev.data as { type?: string; stageLive?: StageLiveState; state?: PortalState };
          if (msg?.type === 'stage_command' && msg.stageLive) {
            setState((prev) => ({
              ...prev,
              stageLive: msg.stageLive!,
            }));
          } else if (msg?.type === 'portal_sync' && msg.state) {
            setState(msg.state);
          }
        };
      } catch {
        bc = null;
      }
    }

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        es = new EventSource('/api/public/stage-stream');
        es.addEventListener('stage', (ev: MessageEvent) => {
          try {
            const incoming = JSON.parse(ev.data) as StageLiveState;
            setState((prev) => {
              if ((incoming.revision || 0) >= (prev.stageLive.revision || 0)) {
                return { ...prev, stageLive: incoming };
              }
              return prev;
            });
          } catch {
            // Ignore malformed event
          }
        });
      } catch {
        es = null;
      }
    }

    const pollId = window.setInterval(async () => {
      try {
        const res = await fetch('/api/public/stage-state');
        if (!res.ok) return;
        const json = (await res.json()) as { ok?: boolean; stageLive?: StageLiveState };
        if (json.ok && json.stageLive) {
          setState((prev) => {
            if ((json.stageLive!.revision || 0) > (prev.stageLive.revision || 0)) {
              return { ...prev, stageLive: json.stageLive! };
            }
            return prev;
          });
        }
      } catch {
        // Silent offline fallback
      }
    }, 3500);

    return () => {
      window.clearInterval(pollId);
      es?.close();
      bc?.close();
      channelRef.current = null;
    };
  }, []);

  const updatePortalState = useCallback(async (updater: (prev: PortalState) => PortalState) => {
    let nextSnapshot: PortalState | null = null;
    setState((prev) => {
      nextSnapshot = updater(prev);
      return nextSnapshot;
    });

    if (nextSnapshot) {
      try {
        channelRef.current?.postMessage({ type: 'portal_sync', state: nextSnapshot });
      } catch {
        // Ignore broadcast error
      }
      try {
        await fetch('/api/portal/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextSnapshot),
        });
      } catch {
        // Keep optimistic update offline
      }
    }
  }, []);

  const setPalette = useCallback(
    (palette: PaletteKey) => {
      const pal = THEME_PALETTES.find((p) => p.key === palette);
      updatePortalState((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          active_palette: palette,
          color_mode: pal?.mode || 'dark',
        },
      }));
    },
    [updatePortalState]
  );

  const sendStageCommand = useCallback(async (patch: Partial<StageLiveState>) => {
    let optimisticStage: StageLiveState | null = null;
    setState((prev) => {
      optimisticStage = {
        ...prev.stageLive,
        ...patch,
        revision: (prev.stageLive.revision || 0) + 1,
        updated_at: Date.now(),
      };
      return { ...prev, stageLive: optimisticStage };
    });

    if (optimisticStage) {
      try {
        channelRef.current?.postMessage({ type: 'stage_command', stageLive: optimisticStage });
      } catch {
        // Ignore broadcast error
      }
    }

    try {
      const res = await fetch('/api/stage/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const json = (await res.json()) as { ok?: boolean; stageLive?: StageLiveState };
        if (json.ok && json.stageLive) {
          setState((prev) => ({ ...prev, stageLive: json.stageLive! }));
        }
      }
    } catch {
      // Optimistic BroadcastChannel already delivered instant local sync
    }
  }, []);

  const resetPortalState = useCallback(async () => {
    const fresh = createInitialPortalState();
    setState(fresh);
    try {
      channelRef.current?.postMessage({ type: 'portal_sync', state: fresh });
      await fetch('/api/portal/reset', { method: 'POST' });
    } catch {
      // Offline fallback
    }
  }, []);

  const restoreSnapshot = useCallback(async (snapshot: PortalState): Promise<boolean> => {
    if (!snapshot || !snapshot.settings || !Array.isArray(snapshot.graduates)) {
      return false;
    }
    setState(snapshot);
    try {
      channelRef.current?.postMessage({ type: 'portal_sync', state: snapshot });
      const res = await fetch('/api/admin/snapshot/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snapshot),
      });
      return res.ok;
    } catch {
      return true;
    }
  }, []);

  const value = useMemo<PortalContextValue>(
    () => ({
      state,
      lang,
      isRtl: lang === 'ar',
      loading,
      setLang,
      setPalette,
      updatePortalState,
      sendStageCommand,
      resetPortalState,
      restoreSnapshot,
      refreshFromServer,
    }),
    [state, lang, loading, setLang, setPalette, updatePortalState, sendStageCommand, resetPortalState, restoreSnapshot, refreshFromServer]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
};

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
