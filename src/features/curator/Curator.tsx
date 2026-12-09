import { motion } from 'framer-motion';
import { Check, FileQuestion, GitBranch, Image as ImageIcon, RotateCcw, Scissors, Sparkles, Tags, UploadCloud, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../app/store';
import { AuthorityBadge, PageHeader, SourceDot, fmtTime } from '../../components/ui';
import { getComponent } from '../../data';

const RULE_LABEL: Record<string, string> = {
  stereotypes: 'Vary roles in case studies',
  'confidential-handling': 'Confidential complaint handling',
  'turn-taking': 'Structured turn-taking',
  language: 'Inclusive language',
  'ppe-fit': 'PPE fit and access',
};

const QUEUE = [
  {
    id: 'q-link',
    Icon: GitBranch,
    title: 'Version link',
    proposal: 'Adaptation of “Fire Safety and Emergency Drills” v3.2 (global, authoritative)',
    evidence: 'Same slide structure; 8 of 10 headings match; country-specific evacuation map added.',
  },
  {
    id: 'q-tags',
    Icon: Tags,
    title: 'Metadata',
    proposal: 'Topic: OSH · Audience: workers, committee · Literacy: low · Gender relevance: evacuation of pregnant workers mentioned on slide 7',
    evidence: 'Extracted from slide text and speaker notes.',
  },
  {
    id: 'q-split',
    Icon: Scissors,
    title: 'Component boundaries',
    proposal: '3 components: Evacuation map walk-through (15′, slides 2–5) · Drill roles (10′, slides 6–7) · Drill debrief (15′, slides 8–10)',
    evidence: 'Split along activity headings and timing notes, not fixed-length chunks.',
  },
  {
    id: 'q-image',
    Icon: ImageIcon,
    title: 'Image description',
    proposal: '“Floor plan of a sewing floor with two marked exits, arrows showing the route to an assembly point outside, and a fire extinguisher by each exit.”',
    evidence: 'Written by a vision-language model so the illustration can be found by what it shows.',
  },
];

function Stat({ label, value, tone = 'text-ink' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="card p-5">
      <p className="eyebrow">{label}</p>
      <p className={`display mt-1 text-5xl tabular-nums ${tone}`}>{value}</p>
    </div>
  );
}

export function Curator() {
  const events = useStore((s) => s.events);
  const gaps = useStore((s) => s.gaps);
  const decisions = useStore((s) => s.curator);
  const decide = useStore((s) => s.decide);
  const [tab, setTab] = useState<'learn' | 'curate'>('learn');

  const used = events.filter((e) => e.type === 'used');
  const counts = new Map<string, number>();
  used.forEach((e) => counts.set(e.ref, (counts.get(e.ref) ?? 0) + 1));
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const max = top[0]?.[1] ?? 1;

  const byRule = new Map<string, { a: number; r: number }>();
  events
    .filter((e) => e.type === 'accepted' || e.type === 'rejected')
    .forEach((e) => {
      const cur = byRule.get(e.ref) ?? { a: 0, r: 0 };
      if (e.type === 'accepted') cur.a++;
      else cur.r++;
      byRule.set(e.ref, cur);
    });

  return (
    <div>
      <PageHeader eyebrow="Step 8 · for the content team" title="Learn & curate">
        Every choice users make feeds back to the people who own the library: which components are used, which suggestions are rejected, and where the library has gaps. Numbers below come only from actions in this browser.
      </PageHeader>

      <div role="tablist" className="mb-8 inline-flex rounded-xl border border-line bg-white p-1">
        {(['learn', 'curate'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`relative rounded-lg px-4 py-2 text-sm font-medium transition ${tab === t ? 'text-white' : 'text-ink-2 hover:text-ink'}`}>
            {tab === t && <motion.span layoutId="cur-tab" className="absolute inset-0 rounded-lg bg-ink" />}
            <span className="relative">{t === 'learn' ? 'Usage & gaps' : 'Review queue'}</span>
          </button>
        ))}
      </div>

      {tab === 'learn' ? (
        <div className="space-y-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Components used" value={used.length} />
            <Stat label="Sections adapted" value={events.filter((e) => e.type === 'adapted').length} tone="text-brand" />
            <Stat label="Gender suggestions accepted" value={events.filter((e) => e.type === 'accepted').length} tone="text-lens" />
            <Stat label="Gender suggestions rejected" value={events.filter((e) => e.type === 'rejected').length} tone="text-muted" />
          </div>

          {events.length === 0 && (
            <div className="card p-8 text-center">
              <p className="font-semibold">No activity yet</p>
              <p className="mt-1 text-sm text-ink-2">Build a session, accept or reject a suggestion, then come back.</p>
              <Link to="/session/demo-sokha" className="btn-primary btn-sm mt-4">
                Open Sokha's session
              </Link>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {top.length > 0 && (
              <section className="card p-6">
                <h2 className="font-semibold">Most-used components</h2>
                <ul className="mt-4 space-y-3">
                  {top.map(([id, n]) => {
                    const c = getComponent(id);
                    if (!c) return null;
                    return (
                      <li key={id}>
                        <div className="flex items-center gap-2 text-[13px]">
                          <SourceDot resourceId={c.resourceId} />
                          <span className="flex-1 truncate">{c.title}</span>
                          <span className="tabular-nums text-muted">{n}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink/5">
                          <motion.div initial={{ width: 0 }} animate={{ width: `${(n / max) * 100}%` }} className="h-full rounded-full bg-ink/70" />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
            {byRule.size > 0 && (
              <section className="card p-6">
                <h2 className="flex items-center gap-2 font-semibold">
                  <Sparkles size={16} className="text-lens" /> Gender suggestions by rule
                </h2>
                <p className="mt-1 text-xs text-muted">Frequent rejections tell the gender team which rules need refining.</p>
                <ul className="mt-4 space-y-3">
                  {[...byRule.entries()].map(([rule, v]) => (
                    <li key={rule} className="text-[13px]">
                      <div className="flex justify-between">
                        <span>{RULE_LABEL[rule] ?? rule}</span>
                        <span className="tabular-nums text-muted">
                          {v.a} accepted · {v.r} rejected
                        </span>
                      </div>
                      <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-ink/5">
                        <span className="h-full bg-lens" style={{ width: `${(v.a / (v.a + v.r)) * 100}%` }} />
                        <span className="h-full bg-ink/20" style={{ width: `${(v.r / (v.a + v.r)) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-semibold">
              <FileQuestion size={16} className="text-warn" /> Library gaps
            </h2>
            <p className="mt-1 text-xs text-muted">Logged when a need cannot be met from approved content. The Toolbox reports the gap instead of writing unsupported guidance.</p>
            {gaps.length ? (
              <ul className="mt-4 divide-y divide-line">
                {gaps.map((g) => (
                  <li key={g.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-[13px]">
                    <span>{g.text}</span>
                    <span className="text-[11px] text-muted">
                      {g.origin} · {fmtTime(g.at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm text-ink-2">
                No gaps logged yet. Try Minh's evaluation clinic, or choose “Maternity protection” as a topic in a new session.
              </p>
            )}
          </section>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-6 py-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <UploadCloud size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Fire Safety Drills — Bangladesh (new upload)</p>
                <p className="text-xs text-muted">PowerPoint · 10 slides · uploaded by a country team (simulated)</p>
              </div>
              <AuthorityBadge authority="unreviewed" />
            </div>
            <ul className="divide-y divide-line">
              {QUEUE.map((q) => {
                const d = decisions[q.id];
                return (
                  <li key={q.id} className="flex gap-4 px-6 py-5">
                    <q.Icon size={18} className="mt-0.5 shrink-0 text-muted" />
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow">AI proposal · {q.title}</p>
                      <p className="mt-1 text-[14px] leading-relaxed">{q.proposal}</p>
                      <p className="mt-1 text-xs text-muted">{q.evidence}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {d ? (
                          <>
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${d === 'confirmed' ? 'bg-auth-soft text-auth' : 'bg-rose-50 text-bad'}`}>
                              {d === 'confirmed' ? <Check size={12} /> : <X size={12} />} {d === 'confirmed' ? 'Confirmed by curator' : 'Rejected by curator'}
                            </span>
                            <button className="btn-ghost btn-sm" onClick={() => decide(q.id, null)}>
                              <RotateCcw size={13} /> Undo
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="btn-primary btn-sm" onClick={() => decide(q.id, 'confirmed')}>
                              <Check size={14} /> Confirm
                            </button>
                            <button className="btn-outline btn-sm" onClick={() => decide(q.id, 'rejected')}>
                              <X size={14} /> Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
          <aside className="space-y-4 text-sm text-ink-2">
            <div className="card p-5">
              <p className="font-semibold text-ink">Humans confirm, AI proposes</p>
              <p className="mt-2 leading-relaxed">
                On upload, the Toolbox proposes tags, component boundaries, version links and image descriptions. A curator confirms or corrects each one. No developer
                is needed for routine updates.
              </p>
            </div>
            <div className="card p-5">
              <p className="font-semibold text-ink">Progress</p>
              <p className="display mt-1 text-4xl">
                {Object.keys(decisions).filter((k) => QUEUE.some((q) => q.id === k)).length}
                <span className="text-xl text-muted"> / {QUEUE.length}</span>
              </p>
              <p className="mt-1 text-xs">decisions made. The resource becomes searchable once its version link and metadata are confirmed.</p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
