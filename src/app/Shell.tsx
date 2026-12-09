import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { JourneyGuide } from '../components/JourneyGuide';
import { SimBadge } from '../components/ui';
import { ROLES } from '../data/taxonomy';
import { useStore } from './store';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/library', label: 'Library' },
  { to: '/clarify', label: 'New session' },
  { to: '/drafts', label: 'My drafts' },
  { to: '/curator', label: 'Curator' },
  { to: '/about', label: 'About' },
];

export function Wordmark() {
  return (
    <NavLink to="/" className="group flex items-center gap-2.5" aria-label="Smart Toolbox home">
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink text-paper shadow-soft transition group-hover:rotate-[-4deg]">
        <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden>
          <path d="M9 9h8.5a3.6 3.6 0 010 7.2H9zM9 16.2h9.5a3.6 3.6 0 010 7.3H9z" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="24.5" cy="8.5" r="2.2" fill="#8B6FE0" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block text-[15px] font-semibold tracking-tight">Smart Toolbox</span>
        <span className="block text-[11px] text-muted">Better Work · concept demo</span>
      </span>
    </NavLink>
  );
}

export function Shell() {
  const role = useStore((s) => s.role);
  const setRole = useStore((s) => s.setRole);
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [loc.pathname]);

  const isWorkspace = loc.pathname.startsWith('/session/');

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="glass no-print sticky top-0 z-40 border-b border-line/70">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6 xl:gap-6">
          <Wordmark />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `relative whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`
                }
              >
                {({ isActive }) => (
                  <>
                    {n.label}
                    {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg bg-ink/[0.06]" transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden 2xl:contents">
              <SimBadge />
            </span>
            <span className="hidden xl:contents 2xl:hidden">
              <SimBadge compact />
            </span>
            <JourneyGuide />
            <label className="hidden items-center gap-2 text-xs text-muted md:flex">
              <span className="hidden 2xl:inline">Viewing as</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as typeof role)}
                aria-label="Viewing as role"
                className="h-8 rounded-lg border border-line-2 bg-white px-2 text-[13px] font-medium text-ink focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                {ROLES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-ghost btn-sm lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu">
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav
              aria-label="Mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-line/70 lg:hidden"
            >
              <div className="grid gap-1 p-3">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `rounded-lg px-3 py-2.5 text-[15px] font-medium ${isActive ? 'bg-ink/[0.06]' : ''}`}>
                    {n.label}
                  </NavLink>
                ))}
                <label className="mt-2 flex items-center justify-between gap-2 px-3 text-sm text-muted">
                  Viewing as
                  <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="h-9 rounded-lg border border-line-2 bg-white px-2 text-sm text-ink">
                    {ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>
                <SimBadge className="mx-3 mt-2 self-start" />
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className={isWorkspace ? '' : 'mx-auto max-w-[1440px] px-4 pb-24 pt-8 sm:px-6 sm:pt-12'}>
        <Outlet />
      </main>

      {!isWorkspace && (
        <footer className="no-print border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>Concept demonstrator by Metric for the Better Work Smart Toolbox tender. All content is synthetic; not official Better Work or ILO guidance.</p>
            <p>No data leaves your browser.</p>
          </div>
        </footer>
      )}
    </div>
  );
}
