import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, Layers, Library as LibraryIcon, Sparkles, Zap } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../app/store';
import { AuthorityBadge, fmtTime, SourceDot, StatusPill } from '../../components/ui';
import { COMPONENTS, RESOURCES, SCENARIOS, familyColor, getComponent } from '../../data';
import { roleLabel } from '../../data/taxonomy';
import { recommendedSet } from '../../domain/recommend';
import { totalMinutes } from '../../domain/session';

const sokhaSet = recommendedSet(SCENARIOS[0].need);

function HeroVisual() {
  const items = sokhaSet.map((id) => getComponent(id)!).filter((c) => c.minutes > 0);
  const total = items.reduce((s, c) => s + c.minutes, 0);
  return (
    <div className="relative mx-auto w-full max-w-[560px] px-2 sm:px-0" aria-hidden>
      <div className="paper-texture absolute -inset-6 rounded-[32px]" />
      {/* Library stack */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="card relative p-4"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="eyebrow">Library · {RESOURCES.length} resources</span>
          <span className="text-[11px] text-muted">{COMPONENTS.length} components</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {['R01', 'R02', 'R04', 'R05'].map((id, i) => {
            const r = RESOURCES.find((x) => x.id === id)!;
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.08 }}
                className="flex items-center gap-2 rounded-lg border border-line bg-paper/60 px-2.5 py-2"
              >
                <SourceDot resourceId={id} size={9} />
                <span className="truncate text-xs font-medium">{r.title.split(' — ')[0]}</span>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Flow arrow */}
      <div className="relative mx-auto flex h-10 w-px justify-center bg-gradient-to-b from-line-2 to-transparent">
        <motion.span
          className="absolute top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-brand"
          animate={{ y: [0, 32], opacity: [0, 1, 0] }}
          transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
          style={{ left: '50%' }}
        />
      </div>

      {/* Session plan */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.5 }}
        className="card relative p-4"
      >
        <div className="mb-1 flex items-center justify-between">
          <span className="eyebrow">Session plan</span>
          <span className="text-[11px] font-semibold tabular-nums text-ink">{total} / 120 min</span>
        </div>
        <p className="display mb-3 text-xl leading-tight">Preventing sexual harassment — 25 line supervisors</p>
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {items.map((c, i) => (
            <motion.span
              key={c.id}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.35 + i * 0.06, duration: 0.4 }}
              style={{ flexGrow: c.minutes, background: familyColor(c.resourceId), transformOrigin: 'left' }}
              className="h-full"
            />
          ))}
        </div>
        <ul className="mt-3 space-y-1.5">
          {items.slice(0, 4).map((c, i) => (
            <motion.li
              key={c.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 + i * 0.06 }}
              className="flex items-center gap-2 text-xs"
            >
              <SourceDot resourceId={c.resourceId} />
              <span className="flex-1 truncate">{c.title}</span>
              <span className="tabular-nums text-muted">{c.minutes}′</span>
            </motion.li>
          ))}
          <li className="pl-4 text-xs text-muted">+ {items.length - 4} more</li>
        </ul>
      </motion.div>

      {/* Floating chips */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1, y: [0, -4, 0] }}
        transition={{ delay: 1.4, y: { repeat: Infinity, duration: 4, ease: 'easeInOut' } }}
        className="absolute -right-2 top-[44%] hidden rounded-xl border border-lens/20 bg-white px-3 py-2 shadow-lift sm:block"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-lens">
          <Sparkles size={14} /> Gender check · 4 suggestions
        </div>
        <p className="mt-0.5 text-[11px] text-muted">Not requested. Relevant here.</p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1, y: [0, 4, 0] }}
        transition={{ delay: 1.2, y: { repeat: Infinity, duration: 5, ease: 'easeInOut' } }}
        className="absolute -left-4 top-[30%] hidden rounded-xl border border-line bg-white px-3 py-2 shadow-lift sm:block"
      >
        <div className="flex flex-wrap gap-1">
          {['Topic', 'Audience', 'Duration'].map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-auth-soft px-2 py-0.5 text-[10px] font-semibold text-auth">
              <Check size={10} strokeWidth={3} /> {t}
            </span>
          ))}
        </div>
        <div className="mt-1.5">
          <AuthorityBadge authority="authoritative" />
        </div>
      </motion.div>
    </div>
  );
}

const FUNCTIONS = [
  {
    Icon: LibraryIcon,
    n: '01',
    title: 'Find the right knowledge',
    text: 'Every package is split into reusable components, tagged and linked to its authoritative version and its adaptations. Images are searchable by what they show.',
    link: { to: '/library', label: 'Browse the library' },
    color: 'text-brand',
  },
  {
    Icon: Layers,
    n: '02',
    title: 'Assemble and adapt',
    text: 'Answer a few structured questions. The Toolbox assembles a complete session from approved components. Every section links to the page it came from.',
    link: { to: '/clarify', label: 'Build a session' },
    color: 'text-auth',
  },
  {
    Icon: Sparkles,
    n: '03',
    title: 'Gender by default',
    text: 'Before you see a draft, it is checked against gender guidance. Relevant, sourced suggestions appear even when you did not ask, and you decide.',
    link: { to: '/session/demo-sokha?panel=lens', label: 'See the gender check' },
    color: 'text-lens',
  },
];

export function Home() {
  const nav = useNavigate();
  const loadScenario = useStore((s) => s.loadScenario);
  const ensureDemo = useStore((s) => s.ensureDemoDraft);
  const role = useStore((s) => s.role);
  const drafts = Object.values(useStore((s) => s.drafts)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const scenarios = [...SCENARIOS].sort((a, b) => (a.need.role === role ? -1 : b.need.role === role ? 1 : 0));

  const startJourney = (id: string) => {
    loadScenario(id);
    nav('/clarify');
  };
  const jump = (id: string) => {
    const sid = ensureDemo(id);
    nav(`/session/${sid}?build=1`);
  };

  return (
    <div className="space-y-24">
      <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow mb-5 flex items-center gap-2">
            <span className="h-px w-8 bg-ink/30" /> Better Work Smart Toolbox · concept
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="display text-[44px] leading-[0.98] sm:text-6xl lg:text-[76px]"
          >
            Find the right knowledge.
            <br />
            <span className="italic text-brand">Build the right session.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-6 max-w-xl text-[17px] leading-relaxed text-ink-2"
          >
            Advisors and trainers answer a few questions. The Toolbox finds the right parts of approved packages and assembles them into a
            complete session. Gender and non-discrimination content is added where it is relevant, and every element links back to its
            source.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <button className="btn-primary h-12 px-6 text-[15px]" onClick={() => startJourney('sokha')}>
              Start Sokha's journey <ArrowRight size={16} />
            </button>
            <Link to="/library" className="btn-outline h-12 px-5 text-[15px]">
              <BookOpen size={16} /> Explore the library
            </Link>
          </motion.div>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
            <Zap size={12} /> About 3 minutes · no sign-in · nothing leaves your browser
          </p>
        </div>
        <HeroVisual />
      </section>

      <section aria-labelledby="functions">
        <h2 id="functions" className="sr-only">
          Three functions
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {FUNCTIONS.map((f, i) => (
            <motion.article
              key={f.n}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08 }}
              className="card group relative overflow-hidden p-6"
            >
              <div className="flex items-center justify-between">
                <f.Icon className={f.color} size={22} />
                <span className="display text-3xl text-ink/15">{f.n}</span>
              </div>
              <h3 className="mt-6 text-lg font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{f.text}</p>
              <Link to={f.link.to} className={`mt-5 inline-flex items-center gap-1 text-sm font-semibold ${f.color} hover:gap-2 transition-all`}>
                {f.link.label} <ArrowRight size={14} />
              </Link>
            </motion.article>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-muted">One pipeline, not three features: gender runs when components are tagged and again when a session is assembled.</p>
      </section>

      <section aria-labelledby="scenarios">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Try it</p>
            <h2 id="scenarios" className="display text-4xl">
              Three people, three needs
            </h2>
          </div>
          <p className="max-w-md text-sm text-ink-2">
            Viewing as <strong>{roleLabel(role)}</strong>. Scenarios for this role are listed first. Each one shows a different behaviour of the
            gender check.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {scenarios.map((s, i) => (
            <motion.article
              key={s.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: i * 0.08 }}
              className={`card flex flex-col p-6 ${s.id === 'sokha' ? 'ring-2 ring-ink/80' : ''}`}
            >
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-paper-2 display text-xl">{s.persona[0]}</span>
                <div>
                  <p className="font-semibold">{s.persona}</p>
                  <p className="text-xs text-muted">{s.personaRole}</p>
                </div>
                {s.id === 'sokha' && <span className="ml-auto rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">From the proposal</span>}
              </div>
              <h3 className="mt-5 text-[17px] font-semibold leading-snug tracking-tight">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.blurb}</p>
              <p className="mt-4 flex gap-2 rounded-xl bg-lens-soft px-3 py-2.5 text-[13px] leading-snug text-lens">
                <Sparkles size={15} className="mt-0.5 shrink-0" />
                {s.highlight}
              </p>
              <div className="mt-auto flex flex-wrap gap-2 pt-6">
                <button className="btn-primary btn-sm" onClick={() => startJourney(s.id)}>
                  Walk through <ArrowRight size={14} />
                </button>
                <button className="btn-ghost btn-sm" onClick={() => jump(s.id)}>
                  Jump to the result
                </button>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {drafts.length > 0 && (
        <section aria-labelledby="recent">
          <div className="mb-4 flex items-end justify-between">
            <h2 id="recent" className="display text-3xl">
              Continue where you left off
            </h2>
            <Link to="/drafts" className="text-sm font-semibold text-brand">
              All drafts
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {drafts.slice(0, 3).map((d) => (
              <Link key={d.id} to={`/session/${d.id}`} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
                <div className="flex items-center justify-between">
                  <StatusPill status={d.status} />
                  <span className="text-[11px] text-muted">{fmtTime(d.updatedAt)}</span>
                </div>
                <p className="mt-2 line-clamp-2 font-semibold">{d.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {d.blocks.length} blocks · {totalMinutes(d.blocks)} min
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
