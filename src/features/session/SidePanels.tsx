import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Download, ExternalLink, FileText, Loader2, Presentation, Printer, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../../app/store';
import { SourcePreview } from '../../components/SourcePreview';
import { AuthorityBadge, SourceDot } from '../../components/ui';
import { getResource } from '../../data';
import { qualityChecks } from '../../domain/session';
import type { Draft, SourceRef } from '../../domain/types';
import { DISCLAIMER, exportDocx, exportPptx } from '../../lib/export';

export function SourcesPanel({ draft, focus, onFocus }: { draft: Draft; focus: SourceRef | null; onFocus: (s: SourceRef) => void }) {
  const used = new Map<string, SourceRef[]>();
  for (const b of draft.blocks) for (const s of b.sources) if (!used.get(s.resourceId)?.some((x) => x.locator === s.locator)) used.set(s.resourceId, [...(used.get(s.resourceId) ?? []), s]);
  const userBlocks = draft.blocks.filter((b) => b.origin === 'user' || b.userEdited);

  return (
    <div className="space-y-5">
      {focus ? (
        <div>
          <p className="eyebrow mb-2">Source of the selected section</p>
          <SourcePreview resourceId={focus.resourceId} locator={focus.locator} />
          <Link to={`/library/${focus.resourceId}?at=${encodeURIComponent(focus.locator)}`} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
            Open full resource in the library <ExternalLink size={12} />
          </Link>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-line-2 p-4 text-center text-sm text-muted">Click any section or source chip to see the exact page it came from.</p>
      )}
      <section>
        <p className="eyebrow mb-2">All sources in this session</p>
        <ul className="space-y-2">
          {[...used.entries()].map(([rid, refs]) => {
            const r = getResource(rid);
            if (!r) return null;
            return (
              <li key={rid} className="rounded-xl border border-line bg-white p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-1.5">
                    <SourceDot resourceId={rid} size={9} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold leading-snug">{r.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <AuthorityBadge authority={r.authority} />
                      <span className="text-[11px] text-muted">
                        {r.country} v{r.version}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {refs.map((s) => (
                        <button
                          key={s.locator}
                          onClick={() => onFocus(s)}
                          className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition ${focus?.resourceId === s.resourceId && focus.locator === s.locator ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink/30'}`}
                        >
                          {s.locator}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        {userBlocks.length > 0 && (
          <p className="mt-3 rounded-xl bg-paper px-3 py-2 text-xs text-ink-2">
            {userBlocks.length} section(s) contain your own wording. They are labelled in the plan and the export, and never presented as source text.
          </p>
        )}
      </section>
    </div>
  );
}

export function ChecksPanel({ draft, onConfirm }: { draft: Draft; onConfirm: (v: boolean) => void }) {
  const checks = qualityChecks(draft);
  const errors = checks.filter((c) => c.status === 'error');
  const [ack, setAck] = useState(draft.humanConfirmed);
  const Icon = { ok: CheckCircle2, warn: AlertTriangle, error: XCircle };
  const cls = { ok: 'text-ok', warn: 'text-warn', error: 'text-bad' };

  return (
    <div className="space-y-5">
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {checks.map((c) => {
          const I = Icon[c.status];
          return (
            <li key={c.id} className="flex gap-3 px-4 py-3">
              <I size={16} className={`mt-0.5 shrink-0 ${cls[c.status]}`} aria-label={c.status} />
              <div>
                <p className="text-[13px] font-semibold">{c.label}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-2">{c.detail}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-[11px] leading-relaxed text-muted">Rule-based checks on structure and traceability. They do not judge whether the content is correct; that is your call.</p>

      <div className="rounded-2xl border border-line bg-white p-4">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck size={16} className="text-auth" /> Human review
        </p>
        {draft.status === 'draft' || !draft.humanConfirmed ? (
          <>
            <label className="mt-3 flex items-start gap-2.5 text-[13px] leading-snug text-ink-2">
              <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-ink" />
              I have read this session plan, checked its sources and decided on every suggestion. Remaining warnings are acknowledged.
            </label>
            {errors.length > 0 && <p className="mt-2 text-xs text-bad">Fix {errors.length} required item(s) above before marking as reviewed.</p>}
            <button className="btn-primary btn-sm mt-3" disabled={!ack || errors.length > 0} onClick={() => onConfirm(true)}>
              Mark as reviewed
            </button>
          </>
        ) : (
          <p className="mt-2 text-[13px] text-ink-2">
            Reviewed by you. Any edit returns the plan to draft. This is your review, not ILO or Better Work approval.
          </p>
        )}
      </div>
    </div>
  );
}

export function ExportPanel({ draft }: { draft: Draft }) {
  const updateDraft = useStore((s) => s.updateDraft);
  const logEvent = useStore((s) => s.logEvent);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const pending = draft.suggestions.filter((s) => s.status === 'pending').length;

  const run = async (kind: 'docx' | 'pptx') => {
    setBusy(kind);
    setError(null);
    try {
      const name = kind === 'docx' ? await exportDocx(draft) : await exportPptx(draft);
      setDone((d) => [...d, name]);
      logEvent({ type: 'exported', ref: kind });
      updateDraft(draft.id, (d) => ({ ...d, status: d.humanConfirmed ? 'exported' : d.status, log: [...d.log, { at: new Date().toISOString(), text: `Exported ${name}` }] }));
    } catch (e) {
      console.error(e);
      setError('Export failed. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const items = [
    { kind: 'docx' as const, Icon: FileText, title: 'Facilitator guide', ext: 'Word · .docx', text: 'Full plan, timings, notes, illustrations, source appendix and review record.' },
    { kind: 'pptx' as const, Icon: Presentation, title: 'Slides', ext: 'PowerPoint · .pptx', text: 'Title, agenda, one slide per section with its source, and a sources slide.' },
  ];

  return (
    <div className="space-y-4">
      {(!draft.humanConfirmed || pending > 0) && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          {pending > 0 ? `${pending} gender suggestion(s) still open. ` : ''}
          {!draft.humanConfirmed ? 'Not yet marked as reviewed. You can still export a draft.' : ''}
        </p>
      )}
      {items.map((it) => (
        <motion.button
          key={it.kind}
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => run(it.kind)}
          disabled={!!busy}
          className="flex w-full items-start gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-soft transition hover:border-ink/25 disabled:opacity-60"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
            {busy === it.kind ? <Loader2 size={18} className="animate-spin" /> : <it.Icon size={18} />}
          </span>
          <span className="flex-1">
            <span className="flex items-center justify-between">
              <span className="text-sm font-semibold">{it.title}</span>
              <Download size={14} className="text-muted" />
            </span>
            <span className="block text-[11px] font-medium text-muted">{it.ext}</span>
            <span className="mt-1 block text-xs leading-relaxed text-ink-2">{it.text}</span>
          </span>
        </motion.button>
      ))}
      <a
        href={`#/print/${draft.id}`}
        target="_blank"
        rel="noreferrer"
        className="flex w-full items-start gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-ink/25"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
          <Printer size={18} />
        </span>
        <span className="flex-1">
          <span className="text-sm font-semibold">Handout & print view</span>
          <span className="block text-[11px] font-medium text-muted">PDF · via your browser's Save as PDF</span>
          <span className="mt-1 block text-xs leading-relaxed text-ink-2">Printable plan and participant handouts, for use offline in the factory.</span>
        </span>
      </a>
      {error && <p className="text-xs text-bad">{error}</p>}
      {done.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 size={14} className="mt-0.5 shrink-0" /> Downloaded: {done.join(', ')}. The plan stays editable; export again any time.
        </p>
      )}
      <p className="text-[11px] leading-relaxed text-muted">
        Every file carries the footer: "{DISCLAIMER}" In the real Toolbox, exports use Better Work's own templates, held as replaceable configuration.
      </p>
    </div>
  );
}
