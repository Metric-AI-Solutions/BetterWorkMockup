import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { ArrowLeft, BookOpenCheck, Check, ClipboardCheck, Download, Plus, Send, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NotFound } from '../../app/App';
import { useDraft, useStore } from '../../app/store';
import { DiffView } from '../../components/DiffView';
import { SourceDot, StatusPill } from '../../components/ui';
import { familyColor, getComponent } from '../../data';
import { audienceLabel } from '../../data/taxonomy';
import { acceptSuggestion, rejectSuggestion, runLens, undoSuggestion } from '../../domain/gender';
import { rankComponents } from '../../domain/recommend';
import { ADAPTATIONS, applyAdaptation, blockFromComponent, interpretRequest, previewAdaptation, qualityChecks, totalMinutes, type AdaptationPreview } from '../../domain/session';
import type { Block, Draft, SourceRef } from '../../domain/types';
import { schedule } from '../../lib/export';
import { BlockCard } from './BlockCard';
import { BuildOverlay } from './BuildOverlay';
import { LensPanel } from './LensPanel';
import { ChecksPanel, ExportPanel, SourcesPanel } from './SidePanels';

type Panel = 'lens' | 'sources' | 'checks' | 'export';
const PANELS: { id: Panel; label: string; Icon: typeof Sparkles }[] = [
  { id: 'lens', label: 'Gender lens', Icon: Sparkles },
  { id: 'sources', label: 'Sources', Icon: BookOpenCheck },
  { id: 'checks', label: 'Review', Icon: ClipboardCheck },
  { id: 'export', label: 'Export', Icon: Download },
];

function Ribbon({ draft, onJump }: { draft: Draft; onJump: (id: string) => void }) {
  const total = totalMinutes(draft.blocks);
  const target = draft.need.minutes;
  const scale = Math.max(total, target);
  return (
    <div>
      <div className="relative flex h-7 gap-[3px]">
        {draft.blocks
          .filter((b) => b.minutes > 0)
          .map((b) => (
            <motion.button
              layout
              key={b.id}
              onClick={() => onJump(b.id)}
              title={`${b.title} · ${b.minutes} min`}
              className="group relative h-full overflow-hidden rounded-md text-left transition hover:brightness-110"
              style={{ width: `${(b.minutes / scale) * 100}%`, background: b.origin === 'user' ? '#94a3b8' : familyColor(b.sources[0]?.resourceId ?? '') }}
            >
              <span className="absolute inset-0 truncate px-1.5 pt-[5px] text-[10px] font-semibold text-white/95">{b.minutes >= 15 ? b.title : ''}</span>
              {(b.origin === 'gender' || b.adaptations?.includes('gender')) && <span className="absolute bottom-0 left-0 right-0 h-1 bg-lens-2" />}
            </motion.button>
          ))}
        <span className="pointer-events-none absolute -bottom-1.5 -top-1.5 w-0.5 rounded bg-ink" style={{ left: `calc(${(target / scale) * 100}% - 1px)` }} aria-hidden />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-muted">
        <span>0′</span>
        <span className={total > target ? 'font-semibold text-bad' : total < target ? 'text-warn' : 'font-semibold text-ok'}>
          {total} of {target} min {total === target ? '✓' : total > target ? `(+${total - target})` : `(−${target - total})`}
        </span>
      </div>
    </div>
  );
}

function AdaptModal({ preview, onApply, onClose }: { preview: AdaptationPreview; onApply: () => void; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-ink/30 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={preview.label}
        initial={{ y: 20, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20, scale: 0.98 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-lift"
      >
        <div className="flex items-start justify-between border-b border-line px-6 py-5">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <Wand2 size={12} /> Proposed change
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{preview.label}</h2>
            {!preview.unsupported && (
              <p className="mt-1 text-sm text-ink-2">
                {preview.changes.length} section(s) change, using approved alternative versions from the same sources.{preview.newTarget ? ` New target: ${preview.newTarget} min.` : ''}
              </p>
            )}
          </div>
          <button className="btn-ghost btn-sm px-2" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {preview.unsupported ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{preview.unsupported}</p>
          ) : (
            preview.changes.map((c) => (
              <div key={c.blockId} className="rounded-2xl border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">{c.title}</p>
                  {c.beforeMinutes !== c.afterMinutes && (
                    <span className="shrink-0 text-xs tabular-nums">
                      <span className="text-muted line-through">{c.beforeMinutes} min</span> → <span className="font-semibold">{c.afterMinutes} min</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-brand">{c.note}</p>
                <DiffView before={c.before} after={c.after} className="mt-3" />
              </div>
            ))
          )}
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-6 py-4">
          <button className="btn-ghost" onClick={onClose}>
            {preview.unsupported ? 'Close' : 'Cancel'}
          </button>
          {!preview.unsupported && (
            <button className="btn-brand" onClick={onApply}>
              <Check size={16} /> Apply changes
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function AddDrawer({ draft, onAdd, onAddOwn, onClose }: { draft: Draft; onAdd: (cid: string) => void; onAddOwn: () => void; onClose: () => void }) {
  const used = new Set(draft.blocks.map((b) => b.componentId));
  const options = rankComponents(draft.need).filter((s) => !used.has(s.component.id));
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="card mt-3 overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <p className="text-sm font-semibold">Add a section</p>
        <button className="btn-ghost btn-sm px-2" onClick={onClose} aria-label="Close">
          <X size={16} />
        </button>
      </div>
      <ul className="scrollbar-thin max-h-72 overflow-y-auto p-2">
        {options.map((s) => (
          <li key={s.component.id}>
            <button onClick={() => onAdd(s.component.id)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-paper">
              <SourceDot resourceId={s.resource.id} />
              <span className="flex-1">
                <span className="font-medium">{s.component.title}</span>
                <span className="block text-[11px] text-muted">{s.resource.title}</span>
              </span>
              <span className="tabular-nums text-muted">{s.component.minutes}′</span>
            </button>
          </li>
        ))}
        {!options.length && <li className="p-3 text-center text-sm text-muted">Every matching component is already in the plan.</li>}
      </ul>
      <div className="border-t border-line p-2">
        <button onClick={onAddOwn} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium hover:bg-paper">
          <Plus size={14} /> Write your own section <span className="text-[11px] font-normal text-muted">(marked as your wording)</span>
        </button>
      </div>
    </motion.div>
  );
}

export function Session() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const ensureDemo = useStore((s) => s.ensureDemoDraft);
  const updateDraft = useStore((s) => s.updateDraft);
  const logEvent = useStore((s) => s.logEvent);
  const logGap = useStore((s) => s.logGap);

  // Deep links to sample sessions work in a fresh browser.
  useEffect(() => {
    if (id?.startsWith('demo-')) ensureDemo(id.slice(5));
  }, [id, ensureDemo]);
  const draft = useDraft(id);

  const panel = (params.get('panel') as Panel) || 'lens';
  const setPanel = (p: Panel) =>
    setParams(
      (prev) => {
        const n = new URLSearchParams(prev);
        n.set('panel', p);
        return n;
      },
      { replace: true },
    );
  const [building, setBuilding] = useState(params.get('build') === '1');
  const [scanning, setScanning] = useState(false);
  const [focus, setFocus] = useState<SourceRef | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [mobilePanel, setMobilePanel] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const [preview, setPreview] = useState<AdaptationPreview | null>(null);
  const [adding, setAdding] = useState(false);
  const [command, setCommand] = useState('');
  const refs = useRef<Record<string, HTMLDivElement | null>>({});

  const update = useCallback(
    (fn: (d: Draft) => Draft, opts: { stale?: boolean } = {}) => {
      if (!id) return;
      updateDraft(id, (d) => {
        const next = fn(d);
        return opts.stale ? { ...next, reviewStale: next.lensRun ? true : next.reviewStale, status: 'draft', humanConfirmed: false } : next;
      });
    },
    [id, updateDraft],
  );

  // The gender check runs before the draft is shown, as in the proposal.
  useEffect(() => {
    if (!draft || building || draft.lensRun) return;
    update((d) => runLens(d));
    setScanning(true);
    if (!params.get('panel')) setPanel('lens');
    const t = setTimeout(() => setScanning(false), 1700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id, draft?.lensRun, building]);

  // Log library gaps found by the lens.
  useEffect(() => {
    draft?.checks.filter((c) => c.status === 'gap').forEach((c) => logGap(c.detail.split('. ')[0] + '.', 'Gender check'));
  }, [draft?.checks, logGap]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const sched = useMemo(() => (draft ? schedule(draft.blocks) : []), [draft]);

  if (!draft) return id?.startsWith('demo-') ? null : <NotFound what="session" />;

  const pendingByBlock = (bid: string) => draft.suggestions.filter((s) => s.status === 'pending' && s.blockId === bid).length;
  const pending = draft.suggestions.filter((s) => s.status === 'pending');
  const checks = qualityChecks(draft);
  const issues = checks.filter((c) => c.status !== 'ok').length;

  const jump = (bid: string) => {
    refs.current[bid]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlash(bid);
    setTimeout(() => setFlash(null), 1400);
  };

  const showSource = (s: SourceRef) => {
    setFocus(s);
    setPanel('sources');
    setMobilePanel(true);
  };

  const changeBlock = (bid: string, patch: Partial<Block>) => update((d) => ({ ...d, blocks: d.blocks.map((b) => (b.id === bid ? { ...b, ...patch } : b)) }), { stale: true });

  const move = (i: number, dir: -1 | 1) =>
    update((d) => {
      const blocks = [...d.blocks];
      const j = i + dir;
      if (j < 0 || j >= blocks.length) return d;
      [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
      return { ...d, blocks };
    });

  const remove = (bid: string) => {
    const idx = draft.blocks.findIndex((b) => b.id === bid);
    const removed = draft.blocks[idx];
    update((d) => ({ ...d, blocks: d.blocks.filter((b) => b.id !== bid), suggestions: d.suggestions.filter((s) => s.blockId !== bid || s.status !== 'pending') }), { stale: true });
    setToast({
      text: `Removed "${removed.title}"`,
      undo: () => update((d) => ({ ...d, blocks: [...d.blocks.slice(0, idx), removed, ...d.blocks.slice(idx)] })),
    });
  };

  const runCommand = (text: string) => {
    const a = interpretRequest(text);
    if (!a) {
      setToast({ text: 'This demo understands: simplify for low literacy, shorten, or make it more visual. Free-form rewriting needs the real AI back end.' });
      return;
    }
    setPreview(previewAdaptation(draft, a));
    setCommand('');
  };

  const PanelBody = (
    <>
      {panel === 'lens' && (
        <LensPanel
          draft={draft}
          onAccept={(sid, text) => {
            const s = draft.suggestions.find((x) => x.id === sid);
            update((d) => acceptSuggestion(d, sid, text));
            logEvent({ type: 'accepted', ref: s?.ruleId ?? sid });
            if (s) setTimeout(() => jump(s.action.type === 'insertAfter' ? `g-${s.source.componentId}` : s.blockId), 80);
          }}
          onReject={(sid, reason) => {
            const s = draft.suggestions.find((x) => x.id === sid);
            update((d) => rejectSuggestion(d, sid, reason));
            logEvent({ type: 'rejected', ref: s?.ruleId ?? sid });
          }}
          onUndo={(sid) => update((d) => undoSuggestion(d, sid))}
          onRerun={() => {
            update((d) => runLens(d));
            setScanning(true);
            setTimeout(() => setScanning(false), 1700);
          }}
          onFocusBlock={(bid) => {
            setMobilePanel(false);
            jump(bid);
          }}
          onSource={(s) => showSource(s.source)}
        />
      )}
      {panel === 'sources' && <SourcesPanel draft={draft} focus={focus} onFocus={setFocus} />}
      {panel === 'checks' && (
        <ChecksPanel
          draft={draft}
          onConfirm={(v) => update((d) => ({ ...d, humanConfirmed: v, status: v ? 'reviewed' : 'draft', log: [...d.log, { at: new Date().toISOString(), text: 'Marked as reviewed by the user' }] }))}
        />
      )}
      {panel === 'export' && <ExportPanel draft={draft} />}
    </>
  );

  return (
    <>
      <AnimatePresence>{building && <BuildOverlay draft={draft} onDone={() => {
        setBuilding(false);
        setParams((p) => { const n = new URLSearchParams(p); n.delete('build'); return n; }, { replace: true });
      }} />}</AnimatePresence>

      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Document */}
        <div className="relative min-w-0 px-4 pb-40 pt-6 sm:px-8 lg:border-r lg:border-line">
          {scanning && (
            <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-full overflow-hidden" aria-hidden>
              <div className="lens-scan h-24 bg-gradient-to-b from-transparent via-lens/15 to-transparent">
                <div className="mt-12 h-0.5 bg-gradient-to-r from-transparent via-lens to-transparent shadow-[0_0_24px_4px_rgba(107,75,196,0.5)]" />
              </div>
            </div>
          )}

          <div className="mx-auto max-w-[860px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link to="/drafts" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
                <ArrowLeft size={14} /> My drafts
              </Link>
              <div className="flex items-center gap-2">
                <StatusPill status={draft.status} />
                <span className="text-[11px] text-muted">Saved in this browser</span>
              </div>
            </div>

            <textarea
              value={draft.title}
              rows={2}
              onChange={(e) => update((d) => ({ ...d, title: e.target.value.replace(/\n/g, ' ') }))}
              aria-label="Session title"
              className="display mt-4 w-full resize-none rounded-lg bg-transparent text-[32px] leading-[1.1] tracking-tight [field-sizing:content] hover:bg-white/60 focus:bg-white focus:outline-none sm:text-[42px]"
            />
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
              <span className="chip">{audienceLabel(draft.need.audience)}</span>
              <span className="chip">{draft.need.groupSize} participants</span>
              {draft.need.country && <span className="chip">{draft.need.country}</span>}
              <span className="chip">{(() => {
                  const n = new Set(draft.blocks.flatMap((b) => b.sources.map((s) => s.resourceId))).size;
                  return `${n} source resource${n === 1 ? '' : 's'}`;
                })()}
              </span>
            </div>

            <div className="mt-6">
              <Ribbon draft={draft} onJump={jump} />
            </div>

            <AnimatePresence>
              {pending.length > 0 && !scanning && (
                <motion.button
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  onClick={() => {
                    setPanel('lens');
                    setMobilePanel(true);
                  }}
                  className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-lens/20 bg-lens-soft px-4 py-3 text-left transition hover:border-lens/40"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lens text-white">
                    <Sparkles size={15} />
                  </span>
                  <span className="flex-1 text-[13.5px] leading-snug text-lens">
                    <strong>The gender check found {pending.length} relevant suggestion{pending.length > 1 ? 's' : ''}</strong>, although you didn't ask. Each one is sourced; you decide.
                  </span>
                  <span className="hidden text-xs font-semibold text-lens sm:block">Review →</span>
                </motion.button>
              )}
              {draft.reviewStale && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-2.5 text-[13px] text-amber-900">
                  Content changed since the last gender check.
                  <button
                    className="font-semibold underline"
                    onClick={() => {
                      update((d) => runLens(d));
                      setScanning(true);
                      setTimeout(() => setScanning(false), 1700);
                    }}
                  >
                    Re-run check
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <section className="mt-8 rounded-2xl border border-line bg-white p-5">
              <p className="eyebrow">Learning objectives</p>
              <ul className="mt-2 space-y-1.5">
                {draft.objectives.map((o) => (
                  <li key={o} className="flex gap-2 text-[14.5px]">
                    <Check size={16} className="mt-0.5 shrink-0 text-auth" /> {o}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11px] text-muted">Taken from the objectives of the selected components; not generated.</p>
            </section>

            <Reorder.Group axis="y" values={draft.blocks} onReorder={(blocks) => update((d) => ({ ...d, blocks }))} as="div" className="mt-4 space-y-3">
              {draft.blocks.map((b, i) => (
                <BlockCard
                  key={b.id}
                  ref={(el) => {
                    refs.current[b.id] = el;
                  }}
                  block={b}
                  index={i}
                  count={draft.blocks.length}
                  start={sched[i]?.label.split('–')[0] ?? ''}
                  pendingSuggestions={pendingByBlock(b.id)}
                  flash={flash === b.id}
                  activeSource={focus}
                  onSource={showSource}
                  onSelect={() => b.sources[0] && setFocus(b.sources[0])}
                  onChange={(p) => changeBlock(b.id, p)}
                  onMove={(dir) => move(i, dir)}
                  onRemove={() => remove(b.id)}
                  onOpenLens={() => {
                    setPanel('lens');
                    setMobilePanel(true);
                  }}
                />
              ))}
            </Reorder.Group>
            {!draft.blocks.length && <p className="mt-4 rounded-2xl border border-dashed border-line-2 p-8 text-center text-sm text-muted">The plan is empty. Add a section to start.</p>}

            <AnimatePresence>
              {adding ? (
                <AddDrawer
                  draft={draft}
                  onClose={() => setAdding(false)}
                  onAdd={(cid) => {
                    const c = getComponent(cid)!;
                    update((d) => ({ ...d, blocks: [...d.blocks, blockFromComponent(c, `b-${c.id}-${Date.now().toString(36)}`)] }), { stale: true });
                    logEvent({ type: 'used', ref: cid });
                    setAdding(false);
                  }}
                  onAddOwn={() => {
                    update(
                      (d) => ({ ...d, blocks: [...d.blocks, { id: `u-${Date.now().toString(36)}`, title: 'Your section', kind: 'discussion', minutes: 5, text: 'Write your own content here.', sources: [], origin: 'user' }] }),
                      { stale: true },
                    );
                    setAdding(false);
                  }}
                />
              ) : (
                <button onClick={() => setAdding(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 py-4 text-sm font-medium text-muted transition hover:border-ink/30 hover:text-ink">
                  <Plus size={16} /> Add a section
                </button>
              )}
            </AnimatePresence>
          </div>

          {/* Command bar */}
          <div className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-30 px-4 lg:right-[420px]">
            <div className="pointer-events-auto glass mx-auto max-w-[720px] rounded-2xl border border-line p-2 shadow-lift">
              <div className="scrollbar-thin flex gap-1.5 overflow-x-auto px-1 pb-2">
                {ADAPTATIONS.map((a) => (
                  <button key={a.id} onClick={() => setPreview(previewAdaptation(draft, a.id))} className="chip shrink-0 hover:border-brand/40 hover:text-brand" title={a.hint}>
                    <Wand2 size={12} /> {a.label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (command.trim()) runCommand(command);
                }}
                className="flex items-center gap-2"
              >
                <input
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="Ask for a change in plain words, e.g. “make the handout simpler”"
                  className="h-10 flex-1 rounded-xl bg-white px-3 text-sm placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/20"
                  aria-label="Ask for a change"
                />
                <button type="submit" className="btn-brand h-10 w-10 px-0" aria-label="Send" disabled={!command.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Inspector (desktop) */}
        <aside className="no-print hidden lg:block">
          <div className="sticky top-16 flex h-[calc(100dvh-4rem)] flex-col">
            <PanelTabs panel={panel} setPanel={setPanel} pending={pending.length} issues={issues} />
            <div className="scrollbar-thin flex-1 overflow-y-auto bg-paper-2/40 px-5 py-5">{PanelBody}</div>
          </div>
        </aside>
      </div>

      {/* Inspector (mobile drawer) */}
      <button
        onClick={() => setMobilePanel(true)}
        className="no-print fixed bottom-[124px] right-4 z-30 flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lift lg:hidden"
      >
        <Sparkles size={15} /> Inspector{pending.length ? ` · ${pending.length}` : ''}
      </button>
      <AnimatePresence>
        {mobilePanel && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/30" onClick={() => setMobilePanel(false)} />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.35 }}
              className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-3xl bg-paper"
              role="dialog"
              aria-modal="true"
              aria-label="Inspector"
            >
              <div className="flex items-center justify-between px-4 pt-3">
                <span className="mx-auto h-1 w-10 rounded-full bg-ink/20" />
              </div>
              <div className="flex items-center">
                <div className="flex-1">
                  <PanelTabs panel={panel} setPanel={setPanel} pending={pending.length} issues={issues} />
                </div>
                <button className="btn-ghost btn-sm mr-2 px-2" onClick={() => setMobilePanel(false)} aria-label="Close inspector">
                  <X size={18} />
                </button>
              </div>
              <div className="scrollbar-thin flex-1 overflow-y-auto px-4 py-4">{PanelBody}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {preview && (
          <AdaptModal
            preview={preview}
            onClose={() => setPreview(null)}
            onApply={() => {
              update((d) => applyAdaptation(d, preview));
              preview.changes.forEach((c) => logEvent({ type: 'adapted', ref: c.blockId }));
              setToast({ text: `Applied: ${preview.label}` });
              setPreview(null);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-36 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lift lg:left-[calc(50%-210px)]"
          >
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                className="inline-flex items-center gap-1 font-semibold text-white underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
              >
                <Undo2 size={14} /> Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="sr-only" aria-live="polite">
        {pending.length ? `${pending.length} gender suggestions pending` : ''}
      </div>
    </>
  );
}

function PanelTabs({ panel, setPanel, pending, issues }: { panel: Panel; setPanel: (p: Panel) => void; pending: number; issues: number }) {
  return (
    <div role="tablist" aria-label="Inspector" className="scrollbar-thin flex gap-1 overflow-x-auto border-b border-line px-3 pt-3">
      {PANELS.map((p) => {
        const active = p.id === panel;
        const badge = p.id === 'lens' ? pending : p.id === 'checks' ? issues : 0;
        return (
          <button
            key={p.id}
            role="tab"
            aria-selected={active}
            onClick={() => setPanel(p.id)}
            className={`relative flex items-center gap-1.5 whitespace-nowrap px-2 pb-3 pt-1.5 text-[13px] font-medium transition ${active ? (p.id === 'lens' ? 'text-lens' : 'text-ink') : 'text-muted hover:text-ink'}`}
          >
            <p.Icon size={14} />
            {p.label}
            {badge > 0 && <span className={`grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white ${p.id === 'lens' ? 'bg-lens' : 'bg-warn'}`}>{badge}</span>}
            {active && <motion.span layoutId="panel-underline" className={`absolute inset-x-1 -bottom-px h-0.5 rounded ${p.id === 'lens' ? 'bg-lens' : 'bg-ink'}`} />}
          </button>
        );
      })}
    </div>
  );
}
