import { AnimatePresence, motion } from 'framer-motion';
import { Image as ImageIcon, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthorityBadge, FormatBadge, PageHeader, SourceDot, fmtDate } from '../../components/ui';
import { COMPONENTS, RESOURCES, componentsOf, getComponent, getResource } from '../../data';
import { CLUSTERS } from '../../data/taxonomy';
import { EMPTY_FILTERS, searchResources, type LibraryFilters } from '../../domain/search';
import type { Authority, Format } from '../../domain/types';

const EXAMPLES = ['complaint role play', 'blocked exit', 'pictures for low literacy', 'PPE', 'Cambodia'];

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? 'border-ink bg-ink text-white' : 'border-line-2 bg-white text-ink-2 hover:border-ink/30'}`}
    >
      {children}
    </button>
  );
}

export function Library() {
  const [q, setQ] = useState('');
  const [f, setF] = useState<LibraryFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(true);
  const hits = useMemo(() => searchResources(q, f), [q, f]);

  const toggle = <K extends 'clusters' | 'formats' | 'authority'>(key: K, v: LibraryFilters[K][number]) =>
    setF((p) => {
      const arr = p[key] as string[];
      return { ...p, [key]: arr.includes(v as string) ? arr.filter((x) => x !== v) : [...arr, v] };
    });

  const active =
    f.clusters.length + f.formats.length + f.authority.length + (f.visualOnly ? 1 : 0) + (f.genderRelevant ? 1 : 0) + (f.showSuperseded ? 1 : 0);

  return (
    <div>
      <PageHeader eyebrow="Knowledge management" title="The library">
        {RESOURCES.length} synthetic resources split into {COMPONENTS.length} reusable components. Each is linked to its authoritative version and its adaptations.
        Search by meaning, keywords, or what an image shows.
      </PageHeader>

      <div className="card p-2">
        <label className="flex items-center gap-3 px-3">
          <Search size={18} className="text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try “role play for handling complaints” or “blocked exit”"
            className="h-12 flex-1 bg-transparent text-[16px] placeholder:text-muted/70 focus:outline-none"
            aria-label="Search the library"
          />
          {q && (
            <button onClick={() => setQ('')} className="text-muted hover:text-ink" aria-label="Clear search">
              <X size={16} />
            </button>
          )}
          <button className="btn-ghost btn-sm" onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <SlidersHorizontal size={14} /> Filters{active ? ` · ${active}` : ''}
          </button>
        </label>
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid gap-4 border-t border-line px-3 py-4 md:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                  <p className="eyebrow mb-2">Topic</p>
                  <div className="flex flex-wrap gap-1.5">
                    {CLUSTERS.map((c) => (
                      <Toggle key={c.id} on={f.clusters.includes(c.id)} onClick={() => toggle('clusters', c.id)}>
                        {c.label}
                      </Toggle>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow mb-2">Status</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['authoritative', 'adaptation', 'unreviewed', 'superseded'] as Authority[]).map((a) => (
                      <Toggle key={a} on={f.authority.includes(a)} onClick={() => toggle('authority', a)}>
                        {a[0].toUpperCase() + a.slice(1)}
                      </Toggle>
                    ))}
                  </div>
                  <p className="eyebrow mb-2 mt-4">Format</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(['docx', 'pptx', 'pdf', 'xlsx'] as Format[]).map((x) => (
                      <Toggle key={x} on={f.formats.includes(x)} onClick={() => toggle('formats', x)}>
                        {x.toUpperCase()}
                      </Toggle>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="eyebrow mb-2">Content</p>
                  <div className="flex flex-wrap gap-1.5">
                    <Toggle on={f.visualOnly} onClick={() => setF((p) => ({ ...p, visualOnly: !p.visualOnly }))}>
                      Has illustrations
                    </Toggle>
                    <Toggle on={f.genderRelevant} onClick={() => setF((p) => ({ ...p, genderRelevant: !p.genderRelevant }))}>
                      Gender-relevant
                    </Toggle>
                    <Toggle on={f.showSuperseded} onClick={() => setF((p) => ({ ...p, showSuperseded: !p.showSuperseded }))}>
                      Include older versions
                    </Toggle>
                  </div>
                  {active > 0 && (
                    <button className="mt-4 text-xs font-semibold text-brand" onClick={() => setF(EMPTY_FILTERS)}>
                      Clear all filters
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>Try:</span>
        {EXAMPLES.map((e) => (
          <button key={e} onClick={() => setQ(e)} className="chip hover:border-ink/30">
            {e}
          </button>
        ))}
      </div>

      <p className="mt-8 text-sm text-ink-2" aria-live="polite">
        {hits.length} resource{hits.length === 1 ? '' : 's'}
        {q ? ` for “${q}”` : ''}
        {!f.showSuperseded && !f.authority.includes('superseded') ? ' · older versions hidden' : ''}
      </p>

      {hits.length === 0 ? (
        <div className="card mt-4 p-10 text-center">
          <p className="font-semibold">Nothing matches</p>
          <p className="mt-1 text-sm text-ink-2">Try a broader word such as “safety” or “harassment”, or clear the filters.</p>
          <button className="btn-outline btn-sm mt-4" onClick={() => { setQ(''); setF(EMPTY_FILTERS); }}>
            Reset search
          </button>
        </div>
      ) : (
        <motion.ul layout className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {hits.map((h) => {
              const r = h.resource;
              const comps = componentsOf(r.id);
              const visual = comps.find((c) => c.visualId);
              const parent = r.parentId ? getResource(r.parentId) : undefined;
              return (
                <motion.li key={r.id} layout initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }}>
                  <Link to={`/library/${r.id}`} className={`card flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift ${r.authority === 'superseded' ? 'opacity-70' : ''}`}>
                    <div className="flex items-center gap-2">
                      <SourceDot resourceId={r.id} size={9} />
                      <span className="text-[11px] font-medium text-muted">{r.packageName}</span>
                      <span className="ml-auto">
                        <FormatBadge format={r.format} />
                      </span>
                    </div>
                    <h2 className="mt-3 text-[16px] font-semibold leading-snug tracking-tight">{r.title}</h2>
                    <p className="mt-1.5 line-clamp-3 text-[13px] leading-relaxed text-ink-2">{r.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <AuthorityBadge authority={r.authority} />
                      {parent && <span className="text-[11px] text-muted">of {parent.title.split(' — ')[0]}</span>}
                      {visual && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                          <ImageIcon size={11} /> Illustrated
                        </span>
                      )}
                      {r.clusters.includes('gender') && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-lens-soft px-2 py-0.5 text-[11px] font-medium text-lens">
                          <Sparkles size={11} /> Gender
                        </span>
                      )}
                    </div>
                    {h.matchedIn.length > 0 && (
                      <p className="mt-3 rounded-lg bg-paper px-2.5 py-1.5 text-[11px] text-ink-2">
                        Matched in {h.matchedIn.join(', ')}
                        {h.matchedComponents.length > 0 && <>: {h.matchedComponents.slice(0, 2).map((id) => getComponent(id)?.title).join(', ')}</>}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-4 text-[11px] text-muted">
                      <span>
                        {r.country} · v{r.version} · {comps.length} components
                      </span>
                      <span>{fmtDate(r.reviewedAt)}</span>
                    </div>
                  </Link>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
