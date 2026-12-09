import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, FileText, Loader2, Presentation, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Visual } from '../components/Visual';
import { SCENARIOS, getComponent, getResource, getScenario, pagesOf } from '../data';
import { audienceLabel, clusterLabel, contextLabel } from '../data/taxonomy';
import { acceptSuggestion, rejectSuggestion, runLens, undoSuggestion } from '../domain/gender';
import { recommendedSet } from '../domain/recommend';
import { assemble, totalMinutes } from '../domain/session';
import type { Block, Draft, SourceRef, Suggestion } from '../domain/types';
import { exportDocx, exportPptx, schedule } from '../lib/export';

type Phase = 'build' | 'check' | 'ready';

export function MetricLogo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 58 58" width={size} height={size} aria-hidden>
      <g fill="#e63946">
        <rect x="1" width="56" height="15" />
        <rect x="1" y="21" width="32" height="15" />
        <rect x="1" y="42" width="56" height="16" />
      </g>
    </svg>
  );
}

const shortTitle = (resourceId: string) => getResource(resourceId)?.title.replace(' — ', ' – ') ?? resourceId;
const isGender = (b: Block) => b.origin === 'gender' || !!b.adaptations?.includes('gender');

function initialScenario() {
  const h = location.hash.replace('#', '');
  return getScenario(h) ? h : 'sokha';
}

/* ---------- Header ---------- */

function Header({ onRestart }: { onRestart: () => void }) {
  return (
    <header className="border-b-2 border-navy/10 bg-cream/95">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-4 sm:px-6">
        <a href="https://metricailab.com/" target="_blank" rel="noreferrer" className="flex items-center gap-2.5">
          <MetricLogo />
          <span className="font-display text-lg font-bold text-navy">Metric AI Lab</span>
        </a>
        <span className="hidden h-6 w-0.5 bg-navy/15 sm:block" />
        <div className="hidden leading-tight sm:block">
          <p className="font-display text-[15px] font-semibold text-navy">Smart Toolbox</p>
          <p className="text-xs text-muted">for ILO Better Work · interactive demo</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden rounded-full bg-navy-soft px-3 py-1 text-xs font-medium text-navy md:inline">Synthetic content · simulated AI</span>
          <button onClick={onRestart} className="pill h-9 border-2 border-navy px-4 text-sm text-navy hover:bg-navy hover:text-white">
            <RotateCcw size={14} /> Restart
          </button>
        </div>
      </div>
    </header>
  );
}

/* ---------- Progress ---------- */

const STEPS = ['Request', 'Build from approved sources', 'Gender check', 'Download'];

function Downloads({ draft, ready }: { draft: Draft; ready: boolean }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const download = async (kind: 'docx' | 'pptx') => {
    setBusy(kind);
    try {
      await (kind === 'docx' ? exportDocx(draft) : exportPptx(draft));
      setDone(true);
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex items-center gap-2">
      {done && <span className="hidden text-[13px] font-medium text-ok sm:inline">✓ Downloaded</span>}
      <button onClick={() => download('docx')} disabled={!ready || !!busy} className="pill h-11 bg-red px-5 text-[15px] text-white hover:bg-navy">
        {busy === 'docx' ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />} Download Word
      </button>
      <button onClick={() => download('pptx')} disabled={!ready || !!busy} className="pill h-11 border-2 border-navy px-4 text-[15px] text-navy hover:bg-navy hover:text-white">
        {busy === 'pptx' ? <Loader2 size={16} className="animate-spin" /> : <Presentation size={16} />} PowerPoint
      </button>
    </div>
  );
}

function Progress({ phase, pending, caption, children }: { phase: Phase; pending: number; caption: string; children: React.ReactNode }) {
  const current = phase === 'build' ? 1 : phase === 'check' ? 2 : pending ? 2 : 3;
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-2">
        {STEPS.map((s, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={s} className="flex items-center gap-2">
              <span
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                  active ? 'bg-red text-white' : done ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line'
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : <span className="tabular-nums">{i + 1}</span>}
                {s}
              </span>
              {i < STEPS.length - 1 && <span className={`hidden h-0.5 w-6 sm:block ${done ? 'bg-navy' : 'bg-line'}`} />}
            </li>
          );
        })}
      </ol>
      <AnimatePresence mode="wait">
        <motion.p
          key={caption}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="mt-3 flex items-center gap-2 text-[15px] text-ink-2"
          aria-live="polite"
        >
          {phase !== 'ready' && <Loader2 size={16} className="animate-spin text-red" />}
          {caption}
        </motion.p>
      </AnimatePresence>
      </div>
      {children}
    </div>
  );
}

/* ---------- Request ---------- */

function RequestPanel({ scenarioId, onPick }: { scenarioId: string; onPick: (id: string) => void }) {
  const sc = getScenario(scenarioId)!;
  const n = sc.need;
  const rows: [string, string][] = [
    ['Topic', clusterLabel(n.cluster)],
    ['Audience', `${n.groupSize} ${audienceLabel(n.audience).toLowerCase()}`],
    ['Time', n.minutes % 60 === 0 ? `${n.minutes / 60} hour${n.minutes > 60 ? 's' : ''}` : `${n.minutes} minutes`],
    ['Country', n.country],
    ['Context', [...n.context.map(contextLabel), n.literacy !== 'standard' ? 'Mixed reading levels' : ''].filter(Boolean).join(' · ') || '—'],
  ];
  return (
    <section className="panel p-5" aria-label="Request">
      <p className="text-xs font-semibold uppercase tracking-wider text-red">The request</p>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-cream p-1" role="tablist" aria-label="Choose a scenario">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={s.id === scenarioId}
            onClick={() => onPick(s.id)}
            className={`rounded-full py-1.5 text-[13px] font-semibold transition-colors ${s.id === scenarioId ? 'bg-navy text-white' : 'text-navy hover:bg-navy-soft'}`}
          >
            {s.persona}
          </button>
        ))}
      </div>
      <div className="mt-5 flex items-center gap-3">
        <span className="font-display grid h-11 w-11 place-items-center rounded-full bg-navy text-lg font-bold text-white">{sc.persona[0]}</span>
        <div>
          <p className="font-display text-lg font-bold leading-tight text-navy">{sc.persona}</p>
          <p className="text-[13px] text-muted">{sc.personaRole}</p>
        </div>
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-ink-2">“{sc.blurb}”</p>
      <dl className="mt-4 space-y-2 border-t-2 border-navy/5 pt-4 text-[13.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[76px_1fr] gap-2">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium text-navy">{v}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[76px_1fr] gap-2">
          <dt className="text-muted">Gender</dt>
          <dd className="font-medium text-red">Not mentioned</dd>
        </div>
      </dl>
      <p className="mt-4 rounded-xl bg-cream px-3 py-2.5 text-[12.5px] leading-snug text-ink-2">
        Filled in through a few guided questions. No prompt writing needed.
      </p>
    </section>
  );
}

/* ---------- Session plan ---------- */

function PlanPanel({
  draft,
  shown,
  phase,
  flash,
  onSource,
}: {
  draft: Draft;
  shown: number;
  phase: Phase;
  flash: string | null;
  onSource: (s: SourceRef) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const sched = schedule(draft.blocks);
  const visible = sched.slice(0, shown);
  const total = totalMinutes(draft.blocks.slice(0, shown));
  const target = draft.need.minutes;
  const sources = new Set(draft.blocks.flatMap((b) => b.sources.map((s) => s.resourceId))).size;

  return (
    <section className="panel relative overflow-hidden" aria-label="Session plan">
      {phase === 'check' && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
          <div className="scan-line h-1/2 bg-gradient-to-b from-transparent via-red/10 to-transparent" />
        </div>
      )}
      <div className="border-b-2 border-navy/5 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-red">Session plan</p>
        <h1 className="font-display mt-1 text-2xl font-bold leading-tight text-navy sm:text-[28px]">{draft.title}</h1>
        <div className="mt-4 flex h-3 gap-[3px] overflow-hidden rounded-full bg-cream">
          {visible
            .filter((s) => s.block.minutes > 0)
            .map((s) => (
              <motion.span
                key={s.block.id}
                layout
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                style={{ width: `${(s.block.minutes / Math.max(target, totalMinutes(draft.blocks))) * 100}%`, transformOrigin: 'left' }}
                className={`h-full ${isGender(s.block) ? 'bg-red' : 'bg-navy'}`}
              />
            ))}
        </div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-[13px] text-muted">
          <span>
            {Math.min(shown, draft.blocks.length)} sections · from {sources} approved source{sources === 1 ? '' : 's'}
          </span>
          <span className={`font-semibold tabular-nums ${total === target ? 'text-ok' : 'text-navy'}`}>
            {total} / {target} min {total === target && '✓'}
          </span>
        </p>
      </div>

      <ol className="divide-y-2 divide-navy/5">
        <AnimatePresence initial={false}>
          {visible.map(({ block: b, label }) => {
            const expanded = open === b.id;
            const g = isGender(b);
            return (
              <motion.li
                key={b.id}
                layout
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0, backgroundColor: flash === b.id ? 'rgba(230,57,70,0.10)' : 'rgba(255,255,255,0)' }}
                transition={{ duration: 0.3 }}
                className={`relative ${g ? 'before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-red' : ''}`}
              >
                <button onClick={() => setOpen(expanded ? null : b.id)} className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-cream/60" aria-expanded={expanded}>
                  <span className="w-11 shrink-0 pt-0.5 font-mono text-xs tabular-nums text-muted">{label.split('–')[0]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-navy">{b.title}</span>
                      {g && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-soft px-2 py-0.5 text-[11px] font-semibold text-red">
                          <Sparkles size={11} /> Gender check
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-muted">
                      {b.sources.length ? `${shortTitle(b.sources[0].resourceId)} · ${b.sources[0].locator}` : 'Your own section'}
                    </span>
                  </span>
                  <span className="shrink-0 pt-0.5 text-[13px] font-semibold tabular-nums text-navy">{b.minutes ? `${b.minutes}′` : '—'}</span>
                  <ChevronDown size={16} className={`mt-0.5 shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <div className="space-y-3 px-5 pb-4 pl-[76px]">
                        {b.text.split(/\n\n+/).map((p, i) => (
                          <p key={i} className={`whitespace-pre-line text-[14px] leading-relaxed ${i > 0 && b.adaptations?.includes('gender') ? 'rounded-lg bg-red-soft px-2 py-1 text-ink' : 'text-ink-2'}`}>
                            {p}
                          </p>
                        ))}
                        {b.visualId && <Visual id={b.visualId} className="max-w-[260px]" />}
                        <div className="flex flex-wrap gap-2">
                          {b.sources.map((s) => (
                            <button
                              key={s.componentId}
                              onClick={() => onSource(s)}
                              className="inline-flex items-center gap-1.5 rounded-full border-2 border-navy/15 px-3 py-1 text-[12px] font-semibold text-navy hover:border-navy"
                            >
                              <FileText size={12} /> View source · {s.locator}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.li>
            );
          })}
        </AnimatePresence>
        {shown < draft.blocks.length &&
          Array.from({ length: Math.min(3, draft.blocks.length - shown) }).map((_, i) => (
            <li key={`sk${i}`} className="flex items-center gap-3 px-5 py-4" aria-hidden>
              <span className="h-3 w-10 rounded bg-cream" />
              <span className="h-3 flex-1 animate-pulse rounded bg-cream" style={{ opacity: 1 - i * 0.3 }} />
            </li>
          ))}
      </ol>

    </section>
  );
}

/* ---------- Gender check ---------- */

function actionSummary(s: Suggestion, draft: Draft) {
  const b = draft.blocks.find((x) => x.id === s.blockId);
  switch (s.action.type) {
    case 'replace':
      return `Swap “${b?.title}” for “${s.action.title}” (same time).`;
    case 'insertAfter':
      return `Add “${s.action.block.title}” after the role play${s.action.trimMinutes ? `; role play shortened by ${s.action.trimMinutes} min to keep ${draft.need.minutes} min` : ''}.`;
    case 'append':
      return `Add to “${b?.title}”: ${s.action.text.slice(0, 110)}…`;
    case 'rewrite':
      return `“${s.action.find}” → “${s.action.replace}” in “${b?.title}”.`;
  }
}

function GenderPanel({
  draft,
  phase,
  onAccept,
  onReject,
  onUndo,
  onAcceptAll,
  onSource,
}: {
  draft: Draft;
  phase: Phase;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onUndo: (id: string) => void;
  onAcceptAll: () => void;
  onSource: (s: SourceRef) => void;
}) {
  const [showChecks, setShowChecks] = useState(false);
  const pending = draft.suggestions.filter((s) => s.status === 'pending');
  const gap = draft.checks.find((c) => c.status === 'gap');

  return (
    <section className="panel overflow-hidden" aria-label="Gender check">
      <div className="bg-navy p-5 text-white">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-red">
          <Sparkles size={14} /> Gender check
        </p>
        <p className="font-display mt-1.5 text-xl font-bold leading-tight">
          {phase !== 'ready'
            ? 'Waiting for the draft…'
            : draft.suggestions.length === 0
              ? 'No additions needed'
              : pending.length
                ? `${pending.length} relevant suggestion${pending.length > 1 ? 's' : ''}`
                : 'All suggestions decided'}
        </p>
        <p className="mt-1.5 text-[13px] leading-snug text-white/70">Runs on every session, even when nobody asks. It only adds approved content where it fits.</p>
      </div>

      <div className="space-y-3 p-4">
        {phase === 'check' && (
          <p className="flex items-center gap-2 rounded-xl bg-cream px-4 py-3 text-sm text-navy">
            <Loader2 size={16} className="animate-spin text-red" /> Checking 6 criteria…
          </p>
        )}
        {phase === 'build' && <p className="rounded-xl bg-cream px-4 py-3 text-sm text-muted">Starts as soon as the plan is assembled.</p>}

        {phase === 'ready' && pending.length > 1 && (
          <button onClick={onAcceptAll} className="pill h-10 w-full bg-red text-sm text-white hover:bg-navy">
            <Check size={16} /> Accept all {pending.length}
          </button>
        )}

        <AnimatePresence initial={false}>
          {phase === 'ready' &&
            draft.suggestions.map((s, i) => {
              const decided = s.status !== 'pending';
              return (
                <motion.article
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: decided ? 0 : i * 0.12 }}
                  className={`rounded-2xl border-2 p-4 ${decided ? 'border-transparent bg-cream' : 'border-red/25 bg-white'}`}
                >
                  <div className="flex items-start gap-2">
                    {decided && (
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-white ${s.status === 'rejected' ? 'bg-muted' : 'bg-ok'}`}>
                        {s.status === 'rejected' ? <X size={12} strokeWidth={3} /> : <Check size={12} strokeWidth={3} />}
                      </span>
                    )}
                    <h3 className={`font-semibold leading-snug ${decided ? 'text-[14px] text-ink-2' : 'text-[15px] text-navy'}`}>{s.title}</h3>
                  </div>
                  {decided ? (
                    <p className="mt-1 pl-7 text-[12.5px] text-muted">
                      {s.status === 'rejected' ? (
                        <>
                          Rejected.{' '}
                          <button onClick={() => onUndo(s.id)} className="font-semibold text-navy underline">
                            Undo
                          </button>
                        </>
                      ) : (
                        'Added to the plan.'
                      )}
                    </p>
                  ) : (
                    <>
                      <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{s.rationale}</p>
                      <p className="mt-2 rounded-lg bg-cream px-3 py-2 text-[12.5px] leading-snug text-navy">{actionSummary(s, draft)}</p>
                      <button onClick={() => onSource(s.source)} className="mt-2 text-[12px] font-semibold text-navy underline decoration-navy/30 underline-offset-2 hover:text-red">
                        Source: {shortTitle(s.source.resourceId)}, {s.source.locator}
                      </button>
                      <div className="mt-3 flex gap-2">
                        <button onClick={() => onAccept(s.id)} className="pill h-9 bg-red px-4 text-[13px] text-white hover:bg-navy">
                          <Check size={14} /> Accept
                        </button>
                        <button onClick={() => onReject(s.id)} className="pill h-9 px-3 text-[13px] text-muted hover:text-navy">
                          Reject
                        </button>
                      </div>
                    </>
                  )}
                </motion.article>
              );
            })}
        </AnimatePresence>

        {phase === 'ready' && draft.suggestions.length === 0 && (
          <div className="rounded-2xl bg-cream p-4 text-[13.5px] leading-relaxed text-ink-2">
            <p className="font-semibold text-navy">Nothing invented.</p>
            {gap ? (
              <p className="mt-1">
                Feedback forms could record results by gender, but the library has no approved guidance on this. The Toolbox adds nothing and logs the gap for the content team.
              </p>
            ) : (
              <p className="mt-1">None of the checks found a relevant issue for this session.</p>
            )}
          </div>
        )}

        {phase === 'ready' && (
          <div>
            <button onClick={() => setShowChecks((v) => !v)} className="flex w-full items-center justify-between px-1 py-2 text-[13px] font-semibold text-navy" aria-expanded={showChecks}>
              What was checked ({draft.checks.length} criteria)
              <ChevronDown size={16} className={`transition-transform ${showChecks ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence initial={false}>
              {showChecks && (
                <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-2 overflow-hidden">
                  {draft.checks.map((c) => (
                    <li key={c.id} className="flex gap-2 text-[12.5px] leading-snug">
                      <span
                        className={`mt-0.5 shrink-0 rounded-full px-1.5 text-[10px] font-bold uppercase ${
                          c.status === 'issue' ? 'bg-red-soft text-red' : c.status === 'pass' ? 'bg-ok-soft text-ok' : c.status === 'gap' ? 'bg-amber-100 text-amber-800' : 'bg-cream text-muted'
                        }`}
                      >
                        {c.status === 'issue' ? 'fix' : c.status === 'na' ? 'n/a' : c.status}
                      </span>
                      <span>
                        <span className="font-semibold text-navy">{c.label}.</span> <span className="text-ink-2">{c.detail}</span>
                      </span>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- Source preview ---------- */

function SourceModal({ src, onClose }: { src: SourceRef; onClose: () => void }) {
  const r = getResource(src.resourceId);
  const page = pagesOf(src.resourceId).find((p) => p.locator === src.locator);
  const c = getComponent(src.componentId);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  if (!r || !page) return null;
  const badge = { authoritative: 'Authoritative version', adaptation: `${r.country} adaptation`, superseded: 'Superseded', unreviewed: 'Not yet reviewed' }[r.authority];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4" onClick={onClose}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Source"
        initial={{ y: 16, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 16, scale: 0.98 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-[20px] bg-white shadow-2xl"
      >
        <div className="flex items-start gap-3 border-b-2 border-navy/5 p-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-red">Source · {page.locator}</p>
            <p className="font-display mt-1 text-lg font-bold leading-snug text-navy">{r.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[12.5px] text-muted">
              <ShieldCheck size={14} className="text-ok" /> {badge} · v{r.version} · {r.format.toUpperCase()}
            </p>
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 text-muted hover:bg-cream hover:text-navy" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="p-5">
          {page.context && <p className="mb-2 text-[12.5px] italic text-muted">{page.context}</p>}
          <p className="font-semibold text-navy">{page.heading}</p>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
            <mark className="rounded bg-red-soft px-0.5 text-ink [box-decoration-break:clone]">{c?.text ?? page.paragraphs[0]}</mark>
          </p>
          {page.visualId && <Visual id={page.visualId} className="mt-4" />}
          <p className="mt-4 text-[12px] text-muted">The highlighted passage is what the session plan reuses. Synthetic sample document.</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------- App ---------- */

export function App() {
  const [scenarioId, setScenarioId] = useState(initialScenario);
  const [run, setRun] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<Phase>('build');
  const [source, setSource] = useState<SourceRef | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);

  // Build the session automatically: no clicks needed to see the demo.
  useEffect(() => {
    const need = getScenario(scenarioId)!.need;
    const d = assemble(need, recommendedSet(need), `demo-${scenarioId}`);
    setDraft(d);
    setShown(0);
    setPhase('build');
    const timers: number[] = [];
    d.blocks.forEach((_, i) => timers.push(window.setTimeout(() => setShown(i + 1), 500 + i * 260)));
    const built = 500 + d.blocks.length * 260 + 200;
    timers.push(window.setTimeout(() => setPhase('check'), built));
    timers.push(
      window.setTimeout(() => {
        setDraft(runLens(d));
        setPhase('ready');
      }, built + 1600),
    );
    history.replaceState(null, '', `#${scenarioId}`);
    return () => timers.forEach(clearTimeout);
  }, [scenarioId, run]);

  if (!draft) return null;
  const pending = draft.suggestions.filter((s) => s.status === 'pending').length;

  const highlight = (id: string) => {
    setFlash(id);
    clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 1600);
  };
  const accept = (id: string) => {
    const s = draft.suggestions.find((x) => x.id === id);
    setDraft((d) => (d ? acceptSuggestion(d, id) : d));
    setShown(99);
    if (s) highlight(s.action.type === 'insertAfter' ? `g-${s.source.componentId}` : s.blockId);
  };
  const acceptAll = () => {
    setDraft((d) => d && d.suggestions.filter((s) => s.status === 'pending').reduce((acc, s) => acceptSuggestion(acc, s.id), d));
    setShown(99);
  };

  const sc = getScenario(scenarioId)!;
  const caption =
    phase === 'build'
      ? `Finding approved components for ${sc.persona} and assembling the session…`
      : phase === 'check'
        ? 'Checking the draft against gender guidance. The request never mentioned gender.'
        : draft.suggestions.length === 0
          ? 'Done. The gender check found nothing relevant to add, so nothing was invented. Ready to download.'
          : pending
            ? `Done. The gender check found ${pending} relevant suggestion${pending > 1 ? 's' : ''}. Accept or reject each one in the Gender check panel.`
            : 'Session ready. Every section links to its source. Download it as an editable Word or PowerPoint file.';

  return (
    <div className="min-h-dvh">
      <Header onRestart={() => setRun((r) => r + 1)} />
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        <Progress phase={phase} pending={pending} caption={caption}>
          <Downloads key={`${scenarioId}-${run}`} draft={draft} ready={phase === 'ready'} />
        </Progress>
        <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)_360px]">
          <RequestPanel scenarioId={scenarioId} onPick={(id) => (id === scenarioId ? setRun((r) => r + 1) : setScenarioId(id))} />
          <PlanPanel draft={draft} shown={shown} phase={phase} flash={flash} onSource={setSource} />
          <div className="lg:sticky lg:top-6">
            <GenderPanel
              draft={draft}
              phase={phase}
              onAccept={accept}
              onReject={(id) => setDraft((d) => (d ? rejectSuggestion(d, id) : d))}
              onUndo={(id) => setDraft((d) => (d ? undoSuggestion(d, id) : d))}
              onAcceptAll={acceptAll}
              onSource={setSource}
            />
          </div>
        </div>
        <p className="mt-8 text-center text-[12px] text-muted">
          Concept demo by Metric AI Lab for ILO RFP/426/2026 (Better Work Smart Toolbox). All content is synthetic and not official Better Work or ILO guidance.
        </p>
      </main>
      <AnimatePresence>{source && <SourceModal src={source} onClose={() => setSource(null)} />}</AnimatePresence>
    </div>
  );
}
