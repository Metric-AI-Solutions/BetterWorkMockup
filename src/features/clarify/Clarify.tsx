import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Filter, Info, Pencil, Presentation, Search, Sparkles, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../app/store';
import { AnimatedNumber } from '../../components/AnimatedNumber';
import { AUDIENCES, CLUSTERS, CONTEXTS, audienceLabel, clusterLabel, contextLabel } from '../../data/taxonomy';
import { funnel } from '../../domain/recommend';
import type { Need } from '../../domain/types';

const STEPS = ['Purpose', 'Topic', 'Audience', 'Time', 'Context', 'Summary'] as const;
const DURATIONS = [45, 60, 90, 120, 180];
const COUNTRIES = ['', 'Bangladesh', 'Cambodia', 'Viet Nam', 'Indonesia', 'Jordan', 'Pakistan', 'Egypt', 'Ethiopia'];

function Option({ selected, onClick, children, className = '' }: { selected: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative rounded-2xl border bg-white p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-soft ${
        selected ? 'border-ink ring-2 ring-ink/10' : 'border-line hover:border-ink/25'
      } ${className}`}
    >
      {selected && (
        <motion.span layoutId={undefined} className="absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full bg-ink text-white">
          <Check size={12} strokeWidth={3} />
        </motion.span>
      )}
      {children}
    </button>
  );
}

function Pill({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
        selected ? 'border-ink bg-ink text-white' : 'border-line-2 bg-white text-ink-2 hover:border-ink/30'
      }`}
    >
      {selected && <Check size={14} strokeWidth={3} />}
      {children}
    </button>
  );
}

function FunnelPanel({ need }: { need: Need }) {
  const stages = funnel(need);
  const max = stages[0].count;
  const final = stages[stages.length - 1].count;
  const chips = [
    need.cluster && clusterLabel(need.cluster),
    need.audience && audienceLabel(need.audience),
    need.cluster && need.audience && `≤ ${need.minutes} min`,
    need.firstSession && need.cluster && need.audience && 'Introductory level',
    need.country && `${need.country} adaptations preferred`,
    need.literacy !== 'standard' && 'Picture-based materials preferred',
    ...need.context.map(contextLabel),
  ].filter(Boolean) as string[];

  return (
    <aside className="card overflow-hidden lg:sticky lg:top-24" aria-label="Search narrowing">
      <div className="border-b border-line px-5 py-4">
        <p className="eyebrow flex items-center gap-1.5">
          <Filter size={12} /> Guided search, live
        </p>
        <p className="mt-1 text-sm text-ink-2">Each answer narrows the library. No prompt writing needed.</p>
      </div>
      <ol className="space-y-3 px-5 py-4">
        {stages.map((s, i) => (
          <li key={s.key} className={s.active ? '' : 'opacity-40'}>
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-ink-2">{s.label}</span>
              <AnimatedNumber value={s.active ? s.count : stages[Math.max(0, i - 1)].count} className="font-semibold text-ink" />
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/5">
              <motion.div
                className={`h-full rounded-full ${i === stages.length - 1 ? 'bg-brand' : 'bg-ink/70'}`}
                initial={false}
                animate={{ width: `${((s.active ? s.count : stages[Math.max(0, i - 1)].count) / max) * 100}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </li>
        ))}
      </ol>
      <div className="border-t border-line bg-paper/60 px-5 py-4">
        <p className="eyebrow mb-2">Informing the search</p>
        <div className="flex flex-wrap gap-1.5">
          <AnimatePresence initial={false}>
            {chips.length ? (
              chips.map((c) => (
                <motion.span key={c} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="chip">
                  {c}
                </motion.span>
              ))
            ) : (
              <span className="text-xs text-muted">Nothing yet.</span>
            )}
          </AnimatePresence>
        </div>
        {need.cluster && need.audience && final === 0 && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">No approved components match yet. You'll see options on the summary.</p>
        )}
      </div>
    </aside>
  );
}

export function Clarify() {
  const need = useStore((s) => s.need);
  const setNeed = useStore((s) => s.setNeed);
  const loadScenario = useStore((s) => s.loadScenario);
  const logGap = useStore((s) => s.logGap);
  const nav = useNavigate();
  const [step, setStep] = useState(need.scenarioId ? 0 : 0);
  const [dir, setDir] = useState(1);

  const stages = useMemo(() => funnel(need), [need]);
  const final = stages[stages.length - 1].count;

  const canNext = [true, !!need.cluster, !!need.audience && need.groupSize > 0, need.minutes > 0, true, final > 0][step];

  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(Math.max(0, Math.min(STEPS.length - 1, n)));
  };

  useEffect(() => {
    if (step === 5 && final === 0 && need.cluster) {
      logGap(`No ${clusterLabel(need.cluster).toLowerCase()} material for ${audienceLabel(need.audience).toLowerCase()}`, 'Guided search');
    }
  }, [step, final, need.cluster, need.audience, logGap]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA' && (e.target as HTMLElement).tagName !== 'BUTTON' && canNext && step < 5) go(step + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const toggleContext = (id: string) =>
    setNeed({ context: need.context.includes(id) ? need.context.filter((c) => c !== id) : [...need.context, id] });

  const Summary = () => {
    const rows: { label: string; value: string; step: number }[] = [
      { label: 'Purpose', value: need.purpose === 'training' ? 'Training session' : 'Advisory discussion', step: 0 },
      { label: 'Topic', value: clusterLabel(need.cluster), step: 1 },
      { label: 'Audience', value: `${audienceLabel(need.audience)} · ${need.groupSize} people`, step: 2 },
      { label: 'Time', value: `${need.minutes} minutes${need.firstSession ? ' · first session on this topic' : ''}`, step: 3 },
      {
        label: 'Context',
        value: [need.country || 'No country', need.literacy === 'standard' ? 'Standard literacy' : `${need.literacy} literacy`, ...need.context.map(contextLabel)].join(' · '),
        step: 4,
      },
    ];
    return (
      <div>
        <h2 className="display text-4xl leading-tight">Here's what I understood</h2>
        <p className="mt-2 text-ink-2">Check and edit anything before searching.</p>
        <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-4 px-5 py-3.5">
              <dt className="w-24 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-wider text-muted">{r.label}</dt>
              <dd className="flex-1 text-[15px]">{r.value}</dd>
              <button className="btn-ghost btn-sm -my-1 px-2" onClick={() => go(r.step)} aria-label={`Edit ${r.label}`}>
                <Pencil size={14} />
              </button>
            </div>
          ))}
        </dl>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-lens-soft px-4 py-3 text-sm text-lens">
          <Sparkles size={16} className="mt-0.5 shrink-0" />
          <span>
            You don't need to ask for gender content. The gender check runs on every draft and proposes additions only where they are relevant.
          </span>
        </p>
        {final === 0 && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">The library doesn't cover this yet</p>
            <p className="mt-1">
              No approved components match {clusterLabel(need.cluster).toLowerCase()} for {audienceLabel(need.audience).toLowerCase()}. The Toolbox will not write
              unsupported guidance. The gap has been logged for the content team (see Curator). Try a related topic or a different audience.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:gap-12">
      <div className="min-w-0">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <ol className="flex flex-wrap items-center gap-1.5" aria-label="Progress">
            {STEPS.map((s, i) => (
              <li key={s}>
                <button
                  onClick={() => (i <= step || canNext ? go(i) : undefined)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    i === step ? 'bg-ink text-white' : i < step ? 'bg-ink/10 text-ink' : 'text-muted hover:text-ink'
                  }`}
                  aria-current={i === step ? 'step' : undefined}
                >
                  {i + 1}. {s}
                </button>
              </li>
            ))}
          </ol>
          {need.scenarioId !== 'sokha' && (
            <button className="btn-ghost btn-sm text-brand" onClick={() => loadScenario('sokha')}>
              Use Sokha's answers
            </button>
          )}
        </div>

        <div className="relative min-h-[420px]">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.section
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: dir * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 && (
                <div>
                  <h2 className="display text-4xl leading-tight sm:text-5xl">What do you need to prepare?</h2>
                  <p className="mt-2 text-ink-2">Choose the kind of output. You can change this later.</p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    <Option selected={need.purpose === 'training'} onClick={() => setNeed({ purpose: 'training' })}>
                      <Presentation className="text-brand" />
                      <p className="mt-4 font-semibold">A training or workshop session</p>
                      <p className="mt-1 text-sm text-ink-2">Timed plan, facilitator notes, activities and handouts.</p>
                    </Option>
                    <Option selected={need.purpose === 'advisory'} onClick={() => setNeed({ purpose: 'advisory' })}>
                      <Users className="text-auth" />
                      <p className="mt-4 font-semibold">An advisory discussion</p>
                      <p className="mt-1 text-sm text-ink-2">Talking points and materials for a meeting with factory staff.</p>
                    </Option>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div>
                  <h2 className="display text-4xl leading-tight sm:text-5xl">What is the topic?</h2>
                  <p className="mt-2 text-ink-2">Topics follow Better Work's compliance clusters (sample list).</p>
                  <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {CLUSTERS.filter((c) => c.id !== 'gender').map((c) => (
                      <Option key={c.id} selected={need.cluster === c.id} onClick={() => setNeed({ cluster: c.id })}>
                        <p className="pr-6 font-semibold leading-snug">{c.label}</p>
                        <p className="mt-1 text-xs text-muted">{c.hint}</p>
                      </Option>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <h2 className="display text-4xl leading-tight sm:text-5xl">Who is it for?</h2>
                  <div className="mt-8 flex flex-wrap gap-2">
                    {AUDIENCES.map((a) => (
                      <Pill key={a.id} selected={need.audience === a.id} onClick={() => setNeed({ audience: a.id })}>
                        {a.label}
                      </Pill>
                    ))}
                  </div>
                  <label className="mt-10 block max-w-md">
                    <span className="flex items-baseline justify-between text-sm font-medium">
                      Group size <span className="display text-3xl tabular-nums">{need.groupSize}</span>
                    </span>
                    <input
                      type="range"
                      min={4}
                      max={60}
                      value={need.groupSize}
                      onChange={(e) => setNeed({ groupSize: +e.target.value })}
                      className="mt-2 w-full accent-ink"
                    />
                  </label>
                  {need.groupSize > 30 && <p className="mt-2 text-sm text-warn">Large group: activities will be split into small groups of 5–6.</p>}
                </div>
              )}

              {step === 3 && (
                <div>
                  <h2 className="display text-4xl leading-tight sm:text-5xl">How much time do you have?</h2>
                  <div className="mt-8 flex flex-wrap gap-2">
                    {DURATIONS.map((m) => (
                      <Pill key={m} selected={need.minutes === m} onClick={() => setNeed({ minutes: m })}>
                        {m >= 60 && m % 60 === 0 ? `${m / 60} hour${m > 60 ? 's' : ''}` : `${m} min`}
                      </Pill>
                    ))}
                  </div>
                  <div className="mt-10">
                    <p className="text-sm font-medium">Is this the group's first session on this topic?</p>
                    <div className="mt-3 flex gap-2">
                      <Pill selected={need.firstSession} onClick={() => setNeed({ firstSession: true })}>
                        Yes, first session
                      </Pill>
                      <Pill selected={!need.firstSession} onClick={() => setNeed({ firstSession: false })}>
                        No, they've had training before
                      </Pill>
                    </div>
                    {need.firstSession && <p className="mt-3 text-sm text-muted">Advanced components (e.g. legal detail) will be left out.</p>}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <h2 className="display text-4xl leading-tight sm:text-5xl">Anything about the context?</h2>
                  <p className="mt-2 text-ink-2">Optional, but it sharpens the match.</p>
                  <div className="mt-8 flex flex-wrap gap-2">
                    {CONTEXTS.map((c) => (
                      <Pill key={c.id} selected={need.context.includes(c.id)} onClick={() => toggleContext(c.id)}>
                        {c.label}
                      </Pill>
                    ))}
                  </div>
                  <div className="mt-8 grid gap-6 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-sm font-medium">Reading level of the group</span>
                      <select className="field mt-2" value={need.literacy} onChange={(e) => setNeed({ literacy: e.target.value as Need['literacy'] })}>
                        <option value="standard">Most people read comfortably</option>
                        <option value="mixed">Mixed reading levels</option>
                        <option value="low">Most people read with difficulty</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-sm font-medium">Country programme (optional)</span>
                      <select className="field mt-2" value={need.country} onChange={(e) => setNeed({ country: e.target.value })}>
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c || 'Not specific'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {need.literacy !== 'standard' && (
                    <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex items-start gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand">
                      <Info size={16} className="mt-0.5 shrink-0" />
                      Picture-based and low-literacy versions will be ranked higher, and handouts can be simplified later.
                    </motion.p>
                  )}
                  <label className="mt-6 block">
                    <span className="text-sm font-medium">Notes (optional)</span>
                    <textarea
                      className="field mt-2 h-24 py-3"
                      placeholder="e.g. the session takes place right after the morning shift"
                      value={need.notes ?? ''}
                      onChange={(e) => setNeed({ notes: e.target.value })}
                    />
                  </label>
                </div>
              )}

              {step === 5 && <Summary />}
            </motion.section>
          </AnimatePresence>
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
          <button className="btn-ghost" onClick={() => (step === 0 ? nav('/') : go(step - 1))}>
            <ArrowLeft size={16} /> Back
          </button>
          {step < 5 ? (
            <button className="btn-primary h-11 px-6" disabled={!canNext} onClick={() => go(step + 1)}>
              Next <ArrowRight size={16} />
            </button>
          ) : (
            <button className="btn-brand h-11 px-6" disabled={!canNext} onClick={() => nav('/find')}>
              <Search size={16} /> Find components
            </button>
          )}
        </div>
      </div>
      <div className="order-first lg:order-none">
        <FunnelPanel need={need} />
      </div>
    </div>
  );
}
