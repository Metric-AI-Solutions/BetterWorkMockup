import { Reorder, useDragControls } from 'framer-motion';
import { ArrowDown, ArrowUp, GripVertical, Pencil, Sparkles, Trash2, UserRound, Wand2 } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { SourceChip } from '../../components/ui';
import { Visual } from '../../components/Visual';
import { KIND_LABEL } from '../../data/taxonomy';
import type { Block, SourceRef } from '../../domain/types';

interface Props {
  block: Block;
  index: number;
  count: number;
  start: string;
  pendingSuggestions: number;
  flash: boolean;
  activeSource: SourceRef | null;
  onSource: (s: SourceRef) => void;
  onSelect: () => void;
  onChange: (patch: Partial<Block>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  onOpenLens: () => void;
}

export const BlockCard = forwardRef<HTMLDivElement, Props>(function BlockCard(
  { block: b, index, count, start, pendingSuggestions, flash, activeSource, onSource, onSelect, onChange, onMove, onRemove, onOpenLens },
  ref,
) {
  const controls = useDragControls();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(b.title);
  const [text, setText] = useState(b.text);

  const save = () => {
    const changed = title !== b.title || text !== b.text;
    if (changed) onChange({ title, text, userEdited: true });
    setEditing(false);
  };

  const isGender = b.origin === 'gender' || b.adaptations?.includes('gender');
  const accent = pendingSuggestions ? 'before:bg-lens' : isGender ? 'before:bg-lens/40' : 'before:bg-transparent';

  return (
    <Reorder.Item value={b} dragListener={false} dragControls={controls} as="div" className="relative">
      <div
        ref={ref}
        onClick={onSelect}
        className={`group relative scroll-mt-40 rounded-2xl border bg-white transition-shadow duration-300 before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full ${accent} ${
          flash ? 'border-ink/40 shadow-lift ring-4 ring-brand/10' : 'border-line shadow-soft hover:shadow-lift'
        }`}
      >
        <div className="flex gap-3 p-4 sm:gap-5 sm:p-5">
          {/* time rail */}
          <div className="hidden w-14 shrink-0 flex-col items-start sm:flex">
            <span className="font-mono text-xs tabular-nums text-muted">{start}</span>
            <label className="mt-2 flex items-baseline gap-0.5" onClick={(e) => e.stopPropagation()}>
              <input
                type="number"
                min={0}
                max={240}
                value={b.minutes}
                onChange={(e) => onChange({ minutes: Math.max(0, +e.target.value || 0) })}
                className="display w-12 rounded-md bg-transparent text-3xl tabular-nums text-ink hover:bg-paper focus:bg-paper focus:outline-none"
                aria-label={`Minutes for ${b.title}`}
              />
              <span className="text-xs text-muted">min</span>
            </label>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">{KIND_LABEL[b.kind]}</span>
              <span className="font-mono text-[11px] text-muted sm:hidden">
                {start} · {b.minutes} min
              </span>
              {b.origin === 'gender' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-lens-soft px-2 py-0.5 text-[10px] font-semibold text-lens">
                  <Sparkles size={10} /> Gender check addition
                </span>
              )}
              {b.adaptations?.includes('gender') && b.origin !== 'gender' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-lens-soft px-2 py-0.5 text-[10px] font-semibold text-lens">
                  <Sparkles size={10} /> Includes gender addition
                </span>
              )}
              {b.adaptations?.some((a) => a !== 'gender') && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                  <Wand2 size={10} /> Adapted: {b.adaptations.filter((a) => a !== 'gender').join(', ')}
                </span>
              )}
              {(b.userEdited || b.origin === 'user') && (
                <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-0.5 text-[10px] font-semibold text-ink-2" title="Your wording is never presented as source text">
                  <UserRound size={10} /> {b.origin === 'user' ? 'Your own section' : 'Edited by you'}
                </span>
              )}
              {pendingSuggestions > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLens();
                  }}
                  className="inline-flex animate-pulse items-center gap-1 rounded-full bg-lens px-2 py-0.5 text-[10px] font-semibold text-white"
                >
                  <Sparkles size={10} /> {pendingSuggestions} suggestion{pendingSuggestions > 1 ? 's' : ''}
                </button>
              )}
            </div>

            {editing ? (
              <div className="mt-2 space-y-2" onClick={(e) => e.stopPropagation()}>
                <input className="field h-10 font-semibold" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Section title" />
                <textarea className="field min-h-40 py-2.5 text-[14px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} aria-label="Section text" />
                <p className="text-[11px] text-muted">Your changes will be marked as your own wording, not source text.</p>
                <div className="flex gap-2">
                  <button className="btn-primary btn-sm" onClick={save}>
                    Save
                  </button>
                  <button
                    className="btn-ghost btn-sm"
                    onClick={() => {
                      setTitle(b.title);
                      setText(b.text);
                      setEditing(false);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="mt-1 text-[17px] font-semibold leading-snug tracking-tight">{b.title}</h3>
                <div className={`mt-2 grid gap-4 ${b.visualId ? 'md:grid-cols-[1fr_200px]' : ''}`}>
                  <div className="space-y-2">
                    {b.text.split(/\n\n+/).map((para, i) => (
                      <p key={i} className={`whitespace-pre-line text-[14.5px] leading-relaxed ${i > 0 && b.adaptations?.includes('gender') ? 'rounded-lg bg-lens-soft/60 px-2 py-1 text-ink' : 'text-ink-2'}`}>
                        {para}
                      </p>
                    ))}
                    {b.notes && <p className="border-l-2 border-line-2 pl-3 text-[13px] italic text-muted">Facilitator note: {b.notes}</p>}
                  </div>
                  {b.visualId && <Visual id={b.visualId} />}
                </div>
              </>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {b.sources.map((s) => (
                <SourceChip
                  key={`${s.componentId}-${s.locator}`}
                  src={s}
                  active={activeSource?.componentId === s.componentId}
                  onClick={() => {
                    onSource(s);
                  }}
                />
              ))}
            </div>
          </div>

          {/* actions */}
          <div className="no-print flex shrink-0 flex-col items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
            <button
              onPointerDown={(e) => controls.start(e)}
              className="hidden cursor-grab touch-none rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink active:cursor-grabbing sm:block"
              aria-label="Drag to reorder"
            >
              <GripVertical size={16} />
            </button>
            <button className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink disabled:opacity-30" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up">
              <ArrowUp size={15} />
            </button>
            <button className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink disabled:opacity-30" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Move down">
              <ArrowDown size={15} />
            </button>
            <button
              className="rounded-lg p-1.5 text-muted hover:bg-paper hover:text-ink"
              onClick={() => {
                setTitle(b.title);
                setText(b.text);
                setEditing(true);
              }}
              aria-label="Edit"
            >
              <Pencil size={15} />
            </button>
            <button className="rounded-lg p-1.5 text-muted hover:bg-rose-50 hover:text-bad" onClick={onRemove} aria-label="Remove section">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </Reorder.Item>
  );
});
