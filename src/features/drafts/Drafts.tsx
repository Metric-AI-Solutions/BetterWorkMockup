import { AnimatePresence, motion } from 'framer-motion';
import { Copy, FilePlus2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../../app/store';
import { PageHeader, StatusPill, fmtTime } from '../../components/ui';
import { familyColor } from '../../data';
import { totalMinutes } from '../../domain/session';

export function Drafts() {
  const drafts = Object.values(useStore((s) => s.drafts)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const del = useStore((s) => s.deleteDraft);
  const dup = useStore((s) => s.duplicateDraft);
  const nav = useNavigate();
  const [confirm, setConfirm] = useState<string | null>(null);

  return (
    <div>
      <PageHeader eyebrow="Saved in this browser" title="My drafts">
        Drafts are kept in this browser only. There is no account and no sync in this demo.
      </PageHeader>
      {drafts.length === 0 ? (
        <div className="card mx-auto max-w-lg p-10 text-center">
          <FilePlus2 className="mx-auto text-muted" />
          <p className="mt-3 font-semibold">No drafts yet</p>
          <p className="mt-1 text-sm text-ink-2">Build a session and it will appear here.</p>
          <div className="mt-5 flex justify-center gap-2">
            <Link to="/clarify" className="btn-primary btn-sm">
              New session
            </Link>
            <Link to="/session/demo-sokha" className="btn-outline btn-sm">
              Open the sample
            </Link>
          </div>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {drafts.map((d) => {
              const pending = d.suggestions.filter((s) => s.status === 'pending').length;
              return (
                <motion.li key={d.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.97 }} className="card flex flex-col p-5">
                  <div className="flex items-center justify-between">
                    <StatusPill status={d.status} />
                    <span className="text-[11px] text-muted">Edited {fmtTime(d.updatedAt)}</span>
                  </div>
                  <Link to={`/session/${d.id}`} className="mt-3 text-[16px] font-semibold leading-snug hover:underline">
                    {d.title}
                  </Link>
                  <div className="mt-3 flex h-2 gap-0.5 overflow-hidden rounded-full">
                    {d.blocks
                      .filter((b) => b.minutes > 0)
                      .map((b) => (
                        <span key={b.id} style={{ flexGrow: b.minutes, background: b.origin === 'user' ? '#94a3b8' : familyColor(b.sources[0]?.resourceId ?? '') }} className="h-full" />
                      ))}
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    {d.blocks.length} sections · {totalMinutes(d.blocks)} of {d.need.minutes} min
                    {pending ? ` · ${pending} gender suggestion(s) open` : ''}
                  </p>
                  <div className="mt-auto flex items-center gap-1 pt-5">
                    <Link to={`/session/${d.id}`} className="btn-primary btn-sm">
                      Open
                    </Link>
                    <button
                      className="btn-ghost btn-sm"
                      onClick={() => {
                        const n = dup(d.id);
                        if (n) nav(`/session/${n}`);
                      }}
                    >
                      <Copy size={14} /> Duplicate
                    </button>
                    {confirm === d.id ? (
                      <span className="ml-auto flex items-center gap-1">
                        <button className="btn-sm btn bg-bad text-white" onClick={() => del(d.id)}>
                          Delete
                        </button>
                        <button className="btn-ghost btn-sm" onClick={() => setConfirm(null)}>
                          Keep
                        </button>
                      </span>
                    ) : (
                      <button className="btn-ghost btn-sm ml-auto px-2 text-muted hover:text-bad" onClick={() => setConfirm(d.id)} aria-label={`Delete ${d.title}`}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}
