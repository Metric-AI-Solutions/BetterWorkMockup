import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, CircleSlash, FileQuestion, Pencil, RefreshCw, RotateCcw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { DiffView } from '../../components/DiffView';
import { SourceChip } from '../../components/ui';
import type { Draft, GenderCheckResult, Suggestion } from '../../domain/types';

const REASONS = ['Not relevant for this group', 'Already covered elsewhere', 'Will handle differently'];

function suggestionPreview(s: Suggestion, draft: Draft) {
  const b = draft.blocks.find((x) => x.id === s.blockId);
  const before = b?.text ?? '';
  switch (s.action.type) {
    case 'replace':
      return { before, after: s.action.text, editable: s.action.text };
    case 'append':
      return { before: '', after: s.action.text, editable: s.action.text };
    case 'rewrite': {
      const re = new RegExp(s.action.find, 'i');
      const m = before.match(re);
      const idx = m?.index ?? 0;
      const start = Math.max(0, before.lastIndexOf('.', idx) + 1);
      const end = before.indexOf('.', idx) + 1 || before.length;
      const sentence = before.slice(start, end).trim();
      return { before: sentence, after: sentence.replace(re, s.action.replace), editable: s.action.replace };
    }
    case 'insertAfter':
      return { before: '', after: s.action.block.text, editable: s.action.block.text };
  }
}

function SuggestionCard({
  s,
  draft,
  index,
  onAccept,
  onReject,
  onUndo,
  onFocusBlock,
  onSource,
}: {
  s: Suggestion;
  draft: Draft;
  index: number;
  onAccept: (text?: string) => void;
  onReject: (reason?: string) => void;
  onUndo: () => void;
  onFocusBlock: () => void;
  onSource: () => void;
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'reject'>('view');
  const p = suggestionPreview(s, draft);
  const [text, setText] = useState(p.editable);
  const block = draft.blocks.find((b) => b.id === s.blockId);
  const decided = s.status !== 'pending';

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.15 + index * 0.12, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={`overflow-hidden rounded-2xl border bg-white ${decided ? 'border-line opacity-80' : 'border-lens/25 shadow-soft'}`}
    >
      <div className={`flex items-start gap-2.5 px-4 pt-4 ${decided ? 'pb-4' : ''}`}>
        <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${decided ? 'bg-ink/5 text-muted' : 'bg-lens-soft text-lens'}`}>
          {s.status === 'accepted' || s.status === 'edited' ? <Check size={13} strokeWidth={3} /> : s.status === 'rejected' ? <X size={13} strokeWidth={3} /> : <Sparkles size={13} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold leading-snug">{s.title}</p>
          {block && (
            <button onClick={onFocusBlock} className="mt-0.5 text-left text-xs text-muted hover:text-ink hover:underline">
              In: {block.title}
            </button>
          )}
          {decided && (
            <p className="mt-1.5 text-xs text-muted">
              {s.status === 'accepted' && 'Accepted and added to the plan.'}
              {s.status === 'edited' && 'Accepted with your edits (marked as your wording).'}
              {s.status === 'rejected' && (
                <>
                  Rejected{s.rejectReason ? `: ${s.rejectReason}` : ''}. It won't be suggested again.{' '}
                  <button onClick={onUndo} className="inline-flex items-center gap-0.5 font-semibold text-ink hover:underline">
                    <RotateCcw size={11} /> Undo
                  </button>
                </>
              )}
            </p>
          )}
        </div>
      </div>
      {!decided && (
        <div className="space-y-3 px-4 pb-4 pt-2">
          <p className="text-[13px] leading-relaxed text-ink-2">{s.rationale}</p>
          {mode === 'edit' ? (
            <textarea value={text} onChange={(e) => setText(e.target.value)} className="field h-36 py-2.5 text-[13px] leading-relaxed" aria-label="Edit suggested text" />
          ) : (
            <div className="rounded-xl border border-line bg-paper/60 p-3">
              <p className="eyebrow mb-1.5">{s.action.type === 'replace' ? 'Replace with' : s.action.type === 'rewrite' ? 'Change' : s.action.type === 'append' ? 'Add to this block' : 'New 10-minute segment'}</p>
              {s.action.type === 'rewrite' ? (
                <DiffView before={p.before} after={p.after} />
              ) : (
                <p className="line-clamp-6 text-[13px] leading-relaxed text-emerald-900">
                  <span className="rounded bg-emerald-100/70 px-0.5 [box-decoration-break:clone]">{p.after}</span>
                </p>
              )}
              {s.action.type === 'insertAfter' && s.action.trimMinutes ? (
                <p className="mt-2 text-xs text-ink-2">
                  Role play shortened by {s.action.trimMinutes} min to keep the session at {draft.need.minutes} min.
                </p>
              ) : null}
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted">Source</span>
            <SourceChip src={s.source} onClick={onSource} />
          </div>
          {mode === 'reject' ? (
            <div className="space-y-2 rounded-xl bg-paper p-3">
              <p className="text-xs font-semibold">Why? (optional, helps the content team)</p>
              <div className="flex flex-wrap gap-1.5">
                {REASONS.map((r) => (
                  <button key={r} className="chip hover:border-ink/30" onClick={() => onReject(r)}>
                    {r}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button className="btn-outline btn-sm" onClick={() => onReject()}>
                  Reject without reason
                </button>
                <button className="btn-ghost btn-sm" onClick={() => setMode('view')}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {mode === 'edit' ? (
                <>
                  <button className="btn-lens btn-sm" onClick={() => onAccept(text)}>
                    <Check size={14} /> Accept edited
                  </button>
                  <button className="btn-ghost btn-sm" onClick={() => setMode('view')}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button className="btn-lens btn-sm" onClick={() => onAccept()}>
                    <Check size={14} /> Accept
                  </button>
                  <button className="btn-outline btn-sm" onClick={() => setMode('edit')}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button className="btn-ghost btn-sm" onClick={() => setMode('reject')}>
                    <X size={14} /> Reject
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </motion.li>
  );
}

const CHECK_ICON: Record<GenderCheckResult['status'], { Icon: typeof Check; cls: string; label: string }> = {
  issue: { Icon: AlertCircle, cls: 'text-lens', label: 'Suggestion' },
  pass: { Icon: Check, cls: 'text-ok', label: 'Passed' },
  na: { Icon: CircleSlash, cls: 'text-muted', label: 'Not applicable' },
  gap: { Icon: FileQuestion, cls: 'text-warn', label: 'Library gap' },
};

export function LensPanel({
  draft,
  onAccept,
  onReject,
  onUndo,
  onRerun,
  onFocusBlock,
  onSource,
}: {
  draft: Draft;
  onAccept: (id: string, text?: string) => void;
  onReject: (id: string, reason?: string) => void;
  onUndo: (id: string) => void;
  onRerun: () => void;
  onFocusBlock: (blockId: string) => void;
  onSource: (s: Suggestion) => void;
}) {
  const pending = draft.suggestions.filter((s) => s.status === 'pending');
  const decided = draft.suggestions.filter((s) => s.status !== 'pending');
  const ordered = [...pending, ...decided];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-lens to-[#5038a3] p-4 text-white">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/70">
          <Sparkles size={12} /> Gender lens
        </p>
        <p className="mt-1.5 text-[15px] font-semibold leading-snug">
          {!draft.lensRun
            ? 'Not run yet'
            : pending.length
              ? `${pending.length} suggestion${pending.length > 1 ? 's' : ''} for this session`
              : draft.suggestions.length
                ? 'All suggestions decided'
                : 'No gender additions needed'}
        </p>
        <p className="mt-1 text-[12px] leading-relaxed text-white/75">
          Checked against the gender guidance (sample R06), although the request didn't mention gender. Additions are proposed only where the topic, audience or context makes them relevant.
        </p>
        {draft.reviewStale && (
          <button onClick={onRerun} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-lens">
            <RefreshCw size={12} /> Content changed — re-run check
          </button>
        )}
        {!draft.lensRun && (
          <button onClick={onRerun} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-lens">
            <Sparkles size={12} /> Run gender check
          </button>
        )}
      </div>

      {ordered.length > 0 && (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {ordered.map((s, i) => (
              <SuggestionCard
                key={s.id}
                s={s}
                draft={draft}
                index={i}
                onAccept={(t) => onAccept(s.id, t)}
                onReject={(r) => onReject(s.id, r)}
                onUndo={() => onUndo(s.id)}
                onFocusBlock={() => onFocusBlock(s.blockId)}
                onSource={() => onSource(s)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {draft.lensRun && (
        <section>
          <p className="eyebrow mb-2">The six checks</p>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {draft.checks.map((c) => {
              const ic = CHECK_ICON[c.status];
              return (
                <li key={c.id} className="flex gap-3 px-4 py-3">
                  <ic.Icon size={16} className={`mt-0.5 shrink-0 ${ic.cls}`} aria-label={ic.label} />
                  <div>
                    <p className="text-[13px] font-semibold">
                      {c.label} <span className={`ml-1 text-[11px] font-medium ${ic.cls}`}>{ic.label}</span>
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{c.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Simulated rule-based checks over synthetic content. In the real Toolbox the checklist is co-designed with Better Work's gender specialists and validated with blind scoring.
          </p>
        </section>
      )}
    </div>
  );
}
