import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { EMPTY_NEED, getScenario } from '../data';
import { recommendedSet } from '../domain/recommend';
import { assemble } from '../domain/session';
import type { Draft, Need, Role } from '../domain/types';

export interface UsageEvent {
  type: 'used' | 'adapted' | 'accepted' | 'rejected' | 'exported';
  ref: string;
  at: string;
}

export interface Gap {
  id: string;
  text: string;
  origin: string;
  at: string;
}

interface State {
  role: Role;
  need: Need;
  selection: string[] | null;
  drafts: Record<string, Draft>;
  events: UsageEvent[];
  gaps: Gap[];
  curator: Record<string, 'confirmed' | 'rejected'>;
  guideOpen: boolean;

  setRole: (r: Role) => void;
  setNeed: (patch: Partial<Need>) => void;
  loadScenario: (id: string) => void;
  clearNeed: () => void;
  setSelection: (ids: string[] | null) => void;
  toggleComponent: (id: string) => void;
  createDraft: (id?: string) => string;
  ensureDemoDraft: (scenarioId: string) => string | null;
  updateDraft: (id: string, fn: (d: Draft) => Draft) => void;
  deleteDraft: (id: string) => void;
  duplicateDraft: (id: string) => string | null;
  logEvent: (e: Omit<UsageEvent, 'at'>) => void;
  logGap: (text: string, origin: string) => void;
  decide: (itemId: string, decision: 'confirmed' | 'rejected' | null) => void;
  setGuideOpen: (open: boolean) => void;
  resetDemo: () => void;
}

const memory = new Map<string, string>();
/** localStorage when available; in-memory otherwise (private windows, blocked storage). */
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      memory.set(k, v);
    }
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
};

export const STORAGE_KEY = 'bw-smart-toolbox-demo';
const now = () => new Date().toISOString();
const newId = () => `d-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const initial = {
  role: 'advisor' as Role,
  need: { ...EMPTY_NEED },
  selection: null,
  drafts: {},
  events: [],
  gaps: [],
  curator: {},
  guideOpen: false,
};

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial,

      setRole: (role) => set({ role }),
      setNeed: (patch) => set((s) => ({ need: { ...s.need, ...patch, scenarioId: patch.scenarioId ?? s.need.scenarioId }, selection: null })),
      loadScenario: (id) => {
        const sc = getScenario(id);
        if (sc) set({ need: { ...sc.need }, role: sc.need.role, selection: null });
      },
      clearNeed: () => set((s) => ({ need: { ...EMPTY_NEED, role: s.role }, selection: null })),
      setSelection: (selection) => set({ selection }),
      toggleComponent: (id) =>
        set((s) => {
          const cur = s.selection ?? recommendedSet(s.need);
          return { selection: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
        }),

      createDraft: (id = newId()) => {
        const { need, selection } = get();
        const ids = selection ?? recommendedSet(need);
        const draft = assemble(need, ids, id);
        set((s) => ({
          drafts: { ...s.drafts, [id]: draft },
          events: [...s.events, ...ids.map((ref) => ({ type: 'used' as const, ref, at: now() }))],
        }));
        return id;
      },

      ensureDemoDraft: (scenarioId) => {
        const id = `demo-${scenarioId}`;
        if (get().drafts[id]) return id;
        const sc = getScenario(scenarioId);
        if (!sc) return null;
        const draft = assemble(sc.need, recommendedSet(sc.need), id);
        set((s) => ({ drafts: { ...s.drafts, [id]: draft } }));
        return id;
      },

      updateDraft: (id, fn) =>
        set((s) => {
          const d = s.drafts[id];
          if (!d) return s;
          return { drafts: { ...s.drafts, [id]: { ...fn(d), updatedAt: now() } } };
        }),

      deleteDraft: (id) =>
        set((s) => {
          const drafts = { ...s.drafts };
          delete drafts[id];
          return { drafts };
        }),

      duplicateDraft: (id) => {
        const d = get().drafts[id];
        if (!d) return null;
        const nid = newId();
        set((s) => ({
          drafts: { ...s.drafts, [nid]: { ...d, id: nid, title: `${d.title} (copy)`, status: 'draft', humanConfirmed: false, createdAt: now(), updatedAt: now() } },
        }));
        return nid;
      },

      logEvent: (e) => set((s) => ({ events: [...s.events, { ...e, at: now() }] })),
      logGap: (text, origin) =>
        set((s) => (s.gaps.some((g) => g.text === text) ? s : { gaps: [...s.gaps, { id: `g${s.gaps.length + 1}`, text, origin, at: now() }] })),
      decide: (itemId, decision) =>
        set((s) => {
          const curator = { ...s.curator };
          if (decision) curator[itemId] = decision;
          else delete curator[itemId];
          return { curator };
        }),
      setGuideOpen: (guideOpen) => set({ guideOpen }),
      resetDemo: () => {
        safeStorage.removeItem(STORAGE_KEY);
        set({ ...initial, need: { ...EMPTY_NEED } });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => { const { guideOpen: _g, ...rest } = s; void _g; return rest; },
      // Unknown or older shapes are discarded rather than trusted.
      migrate: () => ({ ...initial }) as unknown as State,
      merge: (persisted, current) => {
        const p = persisted as Partial<State> | undefined;
        if (!p || typeof p !== 'object' || typeof p.drafts !== 'object') return current;
        return { ...current, ...p };
      },
    },
  ),
);

export const useDraft = (id: string | undefined) => useStore((s) => (id ? s.drafts[id] : undefined));
