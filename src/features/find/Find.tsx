import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ArrowLeft, Check, ChevronDown, Copy, ExternalLink, Eye, Hammer, Layers, RotateCcw, Wand2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../app/store';
import { AuthorityBadge, FormatBadge, Minutes, SourceDot, fmtDate } from '../../components/ui';
import { Visual } from '../../components/Visual';
import { familyColor, familyMembers, getComponent, getResource } from '../../data';
import { KIND_LABEL, audienceLabel, clusterLabel, contextLabel } from '../../data/taxonomy';
import { groupByFamily, rankComponents, recommendedSet, type FamilyGroup, type ScoredComponent } from '../../domain/recommend';

function ComponentRow({ s, selected, onToggle }: { s: ScoredComponent; selected: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  const c = s.component;
  return (
    <li className={`rounded-xl border transition ${selected ? 'border-ink/30 bg-paper/50' : 'border-transparent hover:bg-paper/40'}`}>
      <div className="flex items-start gap-3 p-3">
        <button
          onClick={onToggle}
          role="checkbox"
          aria-checked={selected}
          aria-label={`Include ${c.title}`}
          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition ${selected ? 'border-ink bg-ink text-white' : 'border-line-2 bg-white hover:border-ink/50'}`}
        >
          {selected && <Check size={12} strokeWidth={3.5} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium leading-snug">{c.title}</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{KIND_LABEL[c.kind]}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {s.reasons.map((r) => (
              <span
                key={r.label}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${r.ok ? 'bg-auth-soft text-auth' : 'bg-amber-50 text-amber-800'}`}
              >
                {r.ok ? <Check size={10} strokeWidth={3} /> : <X size={10} strokeWidth={3} />}
                {r.label}
              </span>
            ))}
            {c.visualId && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">Illustrated</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Minutes m={c.minutes} className="text-xs font-medium text-ink-2" />
          <button className="inline-flex items-center gap-1 text-[12px] font-medium text-muted hover:text-ink" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <Eye size={13} /> {open ? 'Hide' : 'Preview'}
          </button>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid gap-4 px-3 pb-4 pl-11 sm:grid-cols-[1fr_200px]">
              <div>
                <p className="text-sm leading-relaxed text-ink-2">{c.text}</p>
                <Link to={`/library/${c.resourceId}?at=${encodeURIComponent(c.locator)}`} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                  View source · {c.locator} <ExternalLink size={12} />
                </Link>
              </div>
              {c.visualId && <Visual id={c.visualId} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function FamilyCard({ g, selection, toggle, index }: { g: FamilyGroup; selection: string[]; toggle: (id: string) => void; index: number }) {
  const [fanned, setFanned] = useState(false);
  const all = familyMembers(g.familyId);
  const hidden = all.filter((r) => r.authority === 'superseded');
  const shown = g.members;
  const lead = all.find((r) => r.authority === 'authoritative') ?? g.lead;
  const leadInResults = shown.includes(lead);
  const overlaps = shown.flatMap((r) => r.overlapIds ?? []);
  const color = familyColor(lead.id);
  const behind = Math.min(all.length - 1, 2);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35 }}
      className="relative"
      style={{ marginTop: behind * 6 }}
    >
      {/* Stacked versions behind the card */}
      {Array.from({ length: behind }).map((_, i) => (
        <div
          key={i}
          aria-hidden
          className="absolute inset-x-0 top-0 h-12 rounded-2xl border border-line bg-white transition-all duration-300"
          style={{ transform: `translateY(${-(i + 1) * 6}px) scale(${1 - (i + 1) * 0.025})`, opacity: 1 - (i + 1) * 0.25, zIndex: -i - 1 }}
        />
      ))}
      <div className="card relative overflow-hidden">
        <div className="absolute inset-y-0 left-0 w-1" style={{ background: color }} />
        <header className="flex flex-wrap items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <AuthorityBadge authority={lead.authority} />
              <FormatBadge format={lead.format} />
              <span className="text-[11px] text-muted">
                {lead.packageName} · v{lead.version} · reviewed {fmtDate(lead.reviewedAt)}
              </span>
            </div>
            <Link to={`/library/${lead.id}`} className="mt-1.5 block text-[17px] font-semibold leading-snug tracking-tight hover:underline">
              {lead.title}
            </Link>
            {!leadInResults && <p className="mt-1 text-xs text-muted">Shown for context: no components from this version match your need.</p>}
          </div>
          {all.length > 1 && (
            <button onClick={() => setFanned((f) => !f)} className="btn-outline btn-sm" aria-expanded={fanned}>
              <Layers size={14} /> {all.length} versions <ChevronDown size={14} className={`transition ${fanned ? 'rotate-180' : ''}`} />
            </button>
          )}
        </header>

        <AnimatePresence initial={false}>
          {fanned && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden border-b border-line bg-paper/50">
              <ul className="space-y-2 px-5 py-3">
                {all.map((r, i) => (
                  <motion.li
                    key={r.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex flex-wrap items-center gap-2 text-sm ${r.authority === 'superseded' ? 'opacity-60' : ''}`}
                    style={{ paddingLeft: r.parentId ? 20 : 0 }}
                  >
                    {r.parentId && <span className="text-muted">└</span>}
                    <AuthorityBadge authority={r.authority} />
                    <Link to={`/library/${r.id}`} className="font-medium hover:underline">
                      {r.country} · v{r.version}
                    </Link>
                    <span className="text-xs text-muted">
                      {r.authority === 'superseded' ? 'Hidden from recommendations' : `reviewed ${fmtDate(r.reviewedAt)}`}
                    </span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="p-2">
          {shown.map((r) => (
            <div key={r.id}>
              {shown.length > 1 && (
                <p className="flex items-center gap-2 px-3 pb-1 pt-3 text-xs font-semibold text-ink-2">
                  <SourceDot resourceId={r.id} /> {r.authority === 'adaptation' ? `${r.country} adaptation` : r.title}
                  <AuthorityBadge authority={r.authority} compact />
                </p>
              )}
              <ul className="space-y-1">
                {g.items
                  .filter((s) => s.resource.id === r.id)
                  .map((s) => (
                    <ComponentRow key={s.component.id} s={s} selected={selection.includes(s.component.id)} onToggle={() => toggle(s.component.id)} />
                  ))}
              </ul>
            </div>
          ))}
        </div>
        {(hidden.length > 0 || overlaps.length > 0) && (
          <footer className="space-y-1 border-t border-line px-5 py-3 text-xs text-muted">
            {hidden.length > 0 && (
              <p className="flex items-center gap-1.5">
                <Copy size={12} /> {hidden.length} older version grouped under the authoritative one and left out.
              </p>
            )}
            {overlaps.map((o) => (
              <p key={o.id} className="flex items-start gap-1.5 text-amber-800">
                <AlertTriangle size={12} className="mt-0.5 shrink-0" /> Possible duplicate of{' '}
                <Link className="font-semibold underline" to={`/library/${o.id}`}>
                  {getResource(o.id)?.title}
                </Link>
                . {o.reason}
              </p>
            ))}
          </footer>
        )}
      </div>
    </motion.article>
  );
}

export function Find() {
  const need = useStore((s) => s.need);
  const stored = useStore((s) => s.selection);
  const setSelection = useStore((s) => s.setSelection);
  const toggle = useStore((s) => s.toggleComponent);
  const createDraft = useStore((s) => s.createDraft);
  const nav = useNavigate();

  const ranked = useMemo(() => rankComponents(need), [need]);
  const groups = useMemo(() => groupByFamily(ranked), [ranked]);
  const recommended = useMemo(() => recommendedSet(need), [need]);
  const selection = stored ?? recommended;
  const items = selection.map((id) => getComponent(id)!).filter(Boolean);
  const total = items.reduce((s, c) => s + c.minutes, 0);
  const diff = total - need.minutes;
  const resourcesUsed = new Set(items.map((c) => c.resourceId)).size;
  const hasOpening = items.some((c) => c.kind === 'opening');
  const hasClose = items.some((c) => ['close', 'evaluation'].includes(c.kind));

  if (!need.cluster || !need.audience) {
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <h1 className="display text-4xl">Tell us what you need first</h1>
        <p className="mt-3 text-ink-2">Results are ranked against your answers. Answer a few questions, or load Sokha's example.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/clarify" className="btn-primary">
            Answer questions
          </Link>
          <button
            className="btn-outline"
            onClick={() => {
              useStore.getState().loadScenario('sokha');
            }}
          >
            Load Sokha's example
          </button>
        </div>
      </div>
    );
  }

  const build = () => {
    const id = createDraft();
    nav(`/session/${id}?build=1`);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <Link to="/clarify" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ArrowLeft size={14} /> Edit answers
        </Link>
        <h1 className="display text-4xl leading-tight sm:text-5xl">
          {ranked.length} components from {groups.length} families
        </h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[clusterLabel(need.cluster), `${audienceLabel(need.audience)} · ${need.groupSize}`, `${need.minutes} min`, need.country, ...need.context.map(contextLabel)]
            .filter(Boolean)
            .map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
        </div>
        <p className="mt-4 max-w-2xl text-sm text-ink-2">
          Ranked by how well each component matches your answers. Versions are grouped under the authoritative one; older versions are left out. A
          recommended set is pre-selected. Change it freely.
        </p>

        {ranked.length === 0 ? (
          <div className="card mt-8 p-8 text-center">
            <p className="font-semibold">No approved components match this need</p>
            <p className="mt-2 text-sm text-ink-2">The Toolbox doesn't write unsupported guidance. The gap is logged for the content team.</p>
            <Link to="/clarify" className="btn-outline mt-4">
              Change answers
            </Link>
          </div>
        ) : (
          <div className="mt-10 space-y-8">
            {groups.map((g, i) => (
              <FamilyCard key={g.familyId} g={g} selection={selection} toggle={toggle} index={i} />
            ))}
          </div>
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <p className="eyebrow">Your selection</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="display text-4xl tabular-nums">{total}</span>
              <span className="text-sm text-muted">of {need.minutes} min</span>
            </p>
            <div className="relative mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-ink/5">
              {items
                .filter((c) => c.minutes > 0)
                .map((c) => (
                  <motion.span
                    key={c.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ width: `${(c.minutes / Math.max(need.minutes, total)) * 100}%`, background: familyColor(c.resourceId) }}
                    className="h-full"
                    title={`${c.title} · ${c.minutes} min`}
                  />
                ))}
            </div>
            <p className="mt-2 text-xs text-muted">
              {items.length} components · {resourcesUsed} resources
            </p>
          </div>
          <ul className="scrollbar-thin max-h-[38vh] space-y-1 overflow-y-auto px-3 py-3">
            <AnimatePresence initial={false}>
              {items.map((c) => (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] hover:bg-paper"
                >
                  <SourceDot resourceId={c.resourceId} />
                  <span className="flex-1 truncate">{c.title}</span>
                  <span className="tabular-nums text-muted">{c.minutes}′</span>
                  <button onClick={() => toggle(c.id)} className="text-muted hover:text-bad" aria-label={`Remove ${c.title}`}>
                    <X size={14} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
            {!items.length && <li className="px-2 py-4 text-center text-sm text-muted">Nothing selected.</li>}
          </ul>
          <div className="space-y-2 border-t border-line px-5 py-4 text-[13px]">
            {diff !== 0 && items.length > 0 && (
              <p className={`flex items-start gap-2 ${Math.abs(diff) > 5 ? 'text-warn' : 'text-ink-2'}`}>
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                {diff > 0 ? `${diff} min over your time. Remove a component or shorten later.` : `${-diff} min left. Add a component, or keep a buffer.`}
              </p>
            )}
            {items.length > 0 && !hasOpening && <p className="flex items-start gap-2 text-ink-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" />No opening selected.</p>}
            {items.length > 0 && !hasClose && <p className="flex items-start gap-2 text-ink-2"><AlertTriangle size={14} className="mt-0.5 shrink-0" />No closing or evaluation selected.</p>}
            {diff === 0 && hasOpening && hasClose && (
              <p className="flex items-center gap-2 text-ok">
                <Check size={14} /> Fits your time exactly, with an opening and a close.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4">
            <button className="btn-ghost btn-sm" onClick={() => setSelection(null)} disabled={stored === null}>
              <Wand2 size={14} /> Recommended set
            </button>
            <button className="btn-ghost btn-sm" onClick={() => setSelection([])} disabled={!items.length}>
              <RotateCcw size={14} /> Clear
            </button>
            <button className="btn-primary mt-1 h-11 w-full" onClick={build} disabled={!items.length}>
              <Hammer size={16} /> Build session
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
