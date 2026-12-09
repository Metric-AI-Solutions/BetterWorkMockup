import { ArrowLeft, Printer } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { NotFound } from '../../app/App';
import { useDraft, useStore } from '../../app/store';
import { Visual } from '../../components/Visual';
import { getResource } from '../../data';
import { audienceLabel, KIND_LABEL } from '../../data/taxonomy';
import { totalMinutes } from '../../domain/session';
import { DISCLAIMER, schedule } from '../../lib/export';

export function PrintView() {
  const { id } = useParams();
  const ensureDemo = useStore((s) => s.ensureDemoDraft);
  useEffect(() => {
    if (id?.startsWith('demo-')) ensureDemo(id.slice(5));
  }, [id, ensureDemo]);
  const d = useDraft(id);
  if (!d) return id?.startsWith('demo-') ? null : <NotFound what="session" />;
  const handouts = d.blocks.filter((b) => b.kind === 'handout' || b.kind === 'visual' || b.visualId);

  return (
    <div className="min-h-dvh bg-paper-2 print:bg-white">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur">
        <Link to={`/session/${d.id}?panel=export`} className="btn-ghost btn-sm">
          <ArrowLeft size={14} /> Back to session
        </Link>
        <button className="btn-primary btn-sm" onClick={() => window.print()}>
          <Printer size={14} /> Print / Save as PDF
        </button>
      </div>

      <article className="mx-auto my-8 max-w-[800px] bg-white p-10 shadow-soft print:my-0 print:max-w-none print:p-0 print:shadow-none">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-adapt">{DISCLAIMER}</p>
        <h1 className="display mt-3 text-4xl leading-tight">{d.title}</h1>
        <p className="mt-1 text-sm text-muted">
          Facilitator plan · {audienceLabel(d.need.audience)} · {d.need.groupSize} participants · {totalMinutes(d.blocks)} min
        </p>

        <h2 className="mt-8 text-lg font-semibold">Objectives</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {d.objectives.map((o) => (
            <li key={o}>{o}</li>
          ))}
        </ul>

        <h2 className="mt-8 text-lg font-semibold">Plan</h2>
        <table className="mt-2 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b-2 border-ink text-left">
              <th className="py-1.5 pr-3">Time</th>
              <th className="py-1.5 pr-3">Section</th>
              <th className="py-1.5">Source</th>
            </tr>
          </thead>
          <tbody>
            {schedule(d.blocks).map((s) => (
              <tr key={s.block.id} className="border-b border-line align-top">
                <td className="py-1.5 pr-3 font-mono text-xs">{s.label}</td>
                <td className="py-1.5 pr-3">
                  {s.block.title} <span className="text-xs text-muted">({KIND_LABEL[s.block.kind]})</span>
                </td>
                <td className="py-1.5 text-xs text-muted">{s.block.origin === 'user' ? 'Your own section' : s.block.sources.map((x) => `${x.resourceId} ${x.locator}`).join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {schedule(d.blocks).map((s) => (
          <section key={s.block.id} className="mt-6 break-inside-avoid">
            <h3 className="font-semibold">
              {s.label} · {s.block.title}
            </h3>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{s.block.text}</p>
            {s.block.notes && <p className="mt-1 text-xs italic text-muted">Facilitator note: {s.block.notes}</p>}
            <p className="mt-1 text-[11px] text-muted">
              {s.block.origin === 'user' ? 'Your own wording.' : `Source: ${s.block.sources.map((x) => `${getResource(x.resourceId)?.title}, ${x.locator}`).join('; ')}`}
              {s.block.userEdited ? ' Includes your own edits.' : ''}
            </p>
          </section>
        ))}

        {handouts.length > 0 && (
          <div className="mt-10 break-before-page">
            <h2 className="display text-3xl">Participant handouts</h2>
            {handouts.map((b) => (
              <section key={b.id} className="mt-6 break-inside-avoid rounded-2xl border-2 border-ink/80 p-6">
                <h3 className="text-xl font-semibold">{b.title.replace(/^Handout:\s*/i, '').replace(/^Poster:\s*/i, '')}</h3>
                {b.visualId && <Visual id={b.visualId} caption={false} className="mt-4 max-w-md" />}
                <p className="mt-4 whitespace-pre-line text-lg leading-relaxed">{b.text}</p>
              </section>
            ))}
          </div>
        )}
        <p className="mt-10 border-t border-line pt-3 text-center text-[11px] text-muted">{DISCLAIMER}</p>
      </article>
    </div>
  );
}
