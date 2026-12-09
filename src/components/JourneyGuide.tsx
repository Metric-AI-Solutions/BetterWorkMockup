import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Compass } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../app/store';

export const JOURNEY = [
  { n: 1, title: 'Start', text: 'Pick "Prepare a training or advisory session".' },
  { n: 2, title: 'Clarify the need', text: 'Short structured questions, one at a time. Each answer narrows the library.' },
  { n: 3, title: 'Find', text: 'Ranked components with reasons, authority and version families.' },
  { n: 4, title: 'Assemble', text: 'A complete session plan built from approved components.' },
  { n: 5, title: 'Gender check', text: 'Relevant gender content proposed, even though nobody asked.' },
  { n: 6, title: 'Review', text: 'See the source of every section, edit, ask for changes.' },
  { n: 7, title: 'Export', text: 'Real Word, PowerPoint and PDF files with a source appendix.' },
  { n: 8, title: 'Learn', text: 'Usage, rejected suggestions and library gaps reach the content team.' },
];

export function useJourneyStep() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  if (pathname === '/') return 1;
  if (pathname.startsWith('/clarify')) return 2;
  if (pathname.startsWith('/find')) return 3;
  if (pathname.startsWith('/session/')) {
    const p = params.get('panel');
    return p === 'lens' ? 5 : p === 'sources' || p === 'checks' ? 6 : p === 'export' ? 7 : 4;
  }
  if (pathname.startsWith('/curator')) return 8;
  return 0;
}

export function JourneyGuide() {
  const open = useStore((s) => s.guideOpen);
  const setOpen = useStore((s) => s.setGuideOpen);
  const loadScenario = useStore((s) => s.loadScenario);
  const ensureDemo = useStore((s) => s.ensureDemoDraft);
  const step = useJourneyStep();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const currentSession = pathname.startsWith('/session/') ? pathname.split('/')[2] : null;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const go = (n: number) => {
    const sid = currentSession ?? ensureDemo('sokha');
    switch (n) {
      case 1:
        return nav('/');
      case 2:
        loadScenario('sokha');
        return nav('/clarify');
      case 3:
        loadScenario('sokha');
        return nav('/find');
      case 4:
        return nav(`/session/${sid}`);
      case 5:
        return nav(`/session/${sid}?panel=lens`);
      case 6:
        return nav(`/session/${sid}?panel=sources`);
      case 7:
        return nav(`/session/${sid}?panel=export`);
      case 8:
        return nav('/curator');
    }
  };

  return (
    <div className="no-print relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`flex h-9 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-[13px] font-medium transition ${open ? 'border-lens bg-lens text-white' : 'border-lens/25 bg-lens-soft text-lens hover:border-lens/50'}`}
      >
        <Compass size={15} />
        <span className="hidden sm:inline">Sokha's journey</span>
        {step > 0 && <span className={`tabular-nums ${open ? 'text-white/80' : 'text-lens/70'}`}>{step}/8</span>}
        <ChevronDown size={14} className={`transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-11 z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-white shadow-lift"
          >
            <div className="border-b border-line px-4 py-3">
              <p className="eyebrow">Walkthrough · proposal §B1</p>
              <p className="text-sm font-semibold">Follow Sokha's journey in 8 steps</p>
            </div>
            <ol className="p-2">
              {JOURNEY.map((j) => {
                const active = j.n === step;
                const done = step > j.n;
                return (
                  <li key={j.n}>
                    <button
                      onClick={() => {
                        go(j.n);
                        setOpen(false);
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition ${active ? 'bg-ink text-white' : 'hover:bg-ink/5'}`}
                      aria-current={active ? 'step' : undefined}
                    >
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${active ? 'bg-white text-ink' : done ? 'bg-auth text-white' : 'bg-ink/10 text-ink-2'}`}>{j.n}</span>
                      <span>
                        <span className="block text-[13px] font-semibold leading-5">{j.title}</span>
                        <span className={`mt-0.5 block text-xs leading-snug ${active ? 'text-white/75' : 'text-muted'}`}>{j.text}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
