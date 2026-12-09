import { AlertTriangle, ArrowLeft, Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { NotFound } from '../../app/App';
import { useStore } from '../../app/store';
import { SourcePreview } from '../../components/SourcePreview';
import { AuthorityBadge, FormatBadge, Minutes, SourceDot, fmtDate } from '../../components/ui';
import { componentsOf, familyMembers, getResource, pagesOf } from '../../data';
import { KIND_LABEL, audienceLabel, clusterLabel } from '../../data/taxonomy';
import { recommendedSet } from '../../domain/recommend';

export function ResourceDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const need = useStore((s) => s.need);
  const selection = useStore((s) => s.selection);
  const toggle = useStore((s) => s.toggleComponent);
  const r = id ? getResource(id) : undefined;
  if (!r) return <NotFound what="resource" />;

  const pages = pagesOf(r.id);
  const at = params.get('at');
  const idx = Math.max(0, pages.findIndex((p) => p.locator === at));
  const page = pages[idx];
  const setPage = (i: number) => setParams({ at: pages[i].locator }, { replace: true });
  const family = familyMembers(r.familyId);
  const comps = componentsOf(r.id);
  const current = selection ?? (need.cluster && need.audience ? recommendedSet(need) : []);
  const canSelect = !!need.cluster && !!need.audience;

  return (
    <div>
      <Link to="/library" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft size={14} /> Library
      </Link>
      <div className="flex flex-wrap items-center gap-2">
        <SourceDot resourceId={r.id} size={10} />
        <span className="text-xs font-medium text-muted">{r.packageName}</span>
        <AuthorityBadge authority={r.authority} />
        <FormatBadge format={r.format} />
      </div>
      <h1 className="display mt-3 max-w-4xl text-4xl leading-[1.05] sm:text-5xl">{r.title}</h1>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-2">{r.summary}</p>
      {r.authority === 'superseded' && (
        <p className="mt-4 flex max-w-3xl items-start gap-2 rounded-xl bg-ink/5 px-4 py-3 text-sm text-ink-2">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" /> This version has been replaced. It is kept for reference and never used in recommendations.
          {r.parentId && (
            <Link className="font-semibold text-brand" to={`/library/${r.parentId}`}>
              Open the current version
            </Link>
          )}
        </p>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label="Document preview" className="min-w-0">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Preview · synthetic sample</p>
            <div className="flex items-center gap-2 text-xs text-muted">
              <button className="btn-ghost btn-sm px-2" onClick={() => setPage(Math.max(0, idx - 1))} disabled={idx === 0} aria-label="Previous page">
                <ChevronLeft size={16} />
              </button>
              <span className="tabular-nums">
                {idx + 1} / {pages.length}
              </span>
              <button className="btn-ghost btn-sm px-2" onClick={() => setPage(Math.min(pages.length - 1, idx + 1))} disabled={idx === pages.length - 1} aria-label="Next page">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-[112px_minmax(0,1fr)]">
            <ol className="scrollbar-thin flex gap-2 overflow-x-auto md:max-h-[620px] md:flex-col md:overflow-y-auto">
              {pages.map((p, i) => (
                <li key={p.locator} className="shrink-0">
                  <button
                    onClick={() => setPage(i)}
                    className={`w-24 rounded-lg border bg-white p-2 text-left transition md:w-full ${i === idx ? 'border-ink ring-2 ring-ink/10' : 'border-line hover:border-ink/30'}`}
                    aria-current={i === idx}
                  >
                    <span className="block text-[10px] font-bold text-muted">{p.locator}</span>
                    <span className="mt-1 line-clamp-3 block text-[10px] leading-tight">{p.heading}</span>
                    <span className="mt-1.5 block space-y-0.5">
                      {[0, 1, 2].map((k) => (
                        <span key={k} className="block h-0.5 rounded bg-ink/10" style={{ width: `${90 - k * 20}%` }} />
                      ))}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div>{page && <SourcePreview resourceId={r.id} locator={page.locator} highlight={!!at && page.locator === at} />}</div>
          </div>
          {at && page?.locator === at && <p className="mt-2 text-xs text-muted">Highlighted: the passage reused in your session.</p>}
        </section>

        <aside className="space-y-6">
          <section className="card p-5">
            <p className="eyebrow mb-3">Metadata</p>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[13px]">
              {[
                ['Topic', r.clusters.map(clusterLabel).join(', ')],
                ['Audience', r.audiences.map(audienceLabel).join(', ')],
                ['Country', r.country],
                ['Version', r.version],
                ['Last reviewed', fmtDate(r.reviewedAt)],
                ['Owner', `${r.owner} (sample)`],
                ['Tags', r.tags.join(', ')],
              ].map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card p-5">
            <p className="eyebrow mb-3">Version family</p>
            <ul className="space-y-2">
              {family
                .sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0))
                .map((m) => (
                  <li key={m.id} style={{ paddingLeft: m.parentId ? 18 : 0 }}>
                    <Link to={`/library/${m.id}`} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] transition hover:bg-paper ${m.id === r.id ? 'bg-paper font-semibold' : ''}`}>
                      {m.parentId && <span className="text-muted">└</span>}
                      <AuthorityBadge authority={m.authority} compact />
                      <span className="flex-1 truncate">
                        {m.country} · v{m.version}
                      </span>
                      {m.id === r.id && <span className="text-[10px] text-muted">viewing</span>}
                    </Link>
                  </li>
                ))}
            </ul>
            {family.length === 1 && <p className="text-xs text-muted">No other versions.</p>}
            {r.overlapIds?.map((o) => (
              <p key={o.id} className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                <span>
                  Possible duplicate:{' '}
                  <Link to={`/library/${o.id}`} className="font-semibold underline">
                    {getResource(o.id)?.title}
                  </Link>
                  . {o.reason}
                </span>
              </p>
            ))}
          </section>

          <section className="card p-5">
            <p className="eyebrow mb-3">Reusable components · {comps.length}</p>
            <ul className="space-y-1">
              {comps.map((c) => {
                const sel = current.includes(c.id);
                return (
                  <li key={c.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-paper">
                    <button onClick={() => setParams({ at: c.locator }, { replace: true })} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-[13px] font-medium">{c.title}</span>
                      <span className="flex gap-2 text-[11px] text-muted">
                        {KIND_LABEL[c.kind]} · {c.locator} · <Minutes m={c.minutes} />
                      </span>
                    </button>
                    {canSelect && r.authority !== 'superseded' && (
                      <button
                        onClick={() => toggle(c.id)}
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border transition ${sel ? 'border-ink bg-ink text-white' : 'border-line-2 hover:border-ink/40'}`}
                        aria-label={sel ? `Remove ${c.title} from selection` : `Add ${c.title} to selection`}
                        title={sel ? 'In your selection' : 'Add to your current selection'}
                      >
                        {sel ? <Check size={13} /> : <Plus size={13} />}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {canSelect && (
              <Link to="/find" className="mt-3 inline-block text-xs font-semibold text-brand">
                Go to your selection →
              </Link>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
