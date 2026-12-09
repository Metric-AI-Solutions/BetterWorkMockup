import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SourceDot } from '../../components/ui';
import { familyColor, getResource } from '../../data';
import type { Draft } from '../../domain/types';

const STAGES = [
  'Selecting approved components',
  'Ordering by teaching flow',
  'Writing timings and transitions',
  'Checking against gender guidance',
];

/** Short, skippable staging of the assembly. The work itself is instant and deterministic. */
export function BuildOverlay({ draft, onDone }: { draft: Draft; onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const blocks = draft.blocks;
  const total = blocks.reduce((s, b) => s + b.minutes, 0);

  useEffect(() => {
    const t = setInterval(() => setStage((s) => s + 1), 650);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (stage >= STAGES.length + 1) onDone();
  }, [stage, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDone]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 } }}
      className="fixed inset-0 z-50 grid place-items-center bg-paper/85 px-4 backdrop-blur-md"
      role="status"
      aria-live="polite"
    >
      <div className="w-full max-w-xl">
        <p className="eyebrow text-center">Assembling your session</p>
        <h2 className="display mt-2 text-center text-3xl leading-tight sm:text-4xl">{draft.title}</h2>

        <div className="mt-8 flex h-5 gap-1">
          {blocks
            .filter((b) => b.minutes > 0)
            .map((b, i) => (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: -40, scaleX: 0.3 }}
                animate={{ opacity: 1, y: 0, scaleX: 1 }}
                transition={{ delay: 0.1 + i * 0.12, type: 'spring', bounce: 0.25, duration: 0.6 }}
                style={{ flexGrow: b.minutes, background: getResource(b.sources[0]?.resourceId) ? familyColor(b.sources[0].resourceId) : '#94a3b8' }}
                className="rounded-md"
              />
            ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] tabular-nums text-muted">
          <span>0′</span>
          <span>{total}′</span>
        </div>

        <ul className="mx-auto mt-6 grid max-w-md gap-1.5">
          {blocks.slice(0, 8).map((b, i) => (
            <motion.li
              key={b.id}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.1 }}
              className="flex items-center gap-2 text-[13px]"
            >
              <SourceDot resourceId={b.sources[0]?.resourceId ?? ''} />
              <span className="flex-1 truncate">{b.title}</span>
              <span className="tabular-nums text-muted">{b.minutes}′</span>
            </motion.li>
          ))}
        </ul>

        <ol className="mx-auto mt-8 max-w-md space-y-2">
          {STAGES.map((s, i) => (
            <li key={s} className={`flex items-center gap-2.5 text-sm transition ${i <= stage ? 'text-ink' : 'text-muted/50'}`}>
              {i < stage ? (
                <Check size={16} className={i === 3 ? 'text-lens' : 'text-ok'} />
              ) : i === stage ? (
                <Loader2 size={16} className={`animate-spin ${i === 3 ? 'text-lens' : 'text-brand'}`} />
              ) : (
                <span className="h-4 w-4 rounded-full border border-line-2" />
              )}
              <span className={i === 3 && i <= stage ? 'font-medium text-lens' : ''}>{s}</span>
            </li>
          ))}
        </ol>
        <div className="mt-8 text-center">
          <button className="btn-ghost btn-sm" onClick={onDone}>
            Skip
          </button>
          <p className="mt-1 text-[11px] text-muted">Simulated: in this demo, assembly is a deterministic rule set over synthetic content.</p>
        </div>
      </div>
    </motion.div>
  );
}
