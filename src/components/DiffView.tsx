import { diffWords } from '../lib/diff';

export function DiffView({ before, after, className = '' }: { before: string; after: string; className?: string }) {
  const parts = diffWords(before, after);
  const same = parts.filter((p) => p.type === 'same').reduce((n, p) => n + p.text.length, 0);
  // Heavy rewrites read better side by side than as an inline diff.
  if (before && same / Math.max(before.length, after.length) < 0.55) {
    return (
      <div className={`grid gap-3 sm:grid-cols-2 ${className}`}>
        <div className="rounded-xl bg-rose-50/70 p-3">
          <p className="eyebrow mb-1 text-rose-900/60">Before</p>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink-2">{before}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3">
          <p className="eyebrow mb-1 text-emerald-900/60">After</p>
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-emerald-950">{after}</p>
        </div>
      </div>
    );
  }
  return (
    <p className={`whitespace-pre-line text-[13px] leading-relaxed ${className}`}>
      {parts.map((p, i) =>
        p.type === 'same' ? (
          <span key={i} className="text-ink-2">{p.text}</span>
        ) : p.type === 'add' ? (
          <ins key={i} className="rounded bg-emerald-100/80 px-0.5 text-emerald-900 no-underline decoration-emerald-400">{p.text}</ins>
        ) : (
          <del key={i} className="rounded bg-rose-100/70 px-0.5 text-rose-900/70 decoration-rose-400">{p.text}</del>
        ),
      )}
    </p>
  );
}
