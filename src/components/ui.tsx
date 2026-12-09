import { CheckCircle2, CircleDashed, Clock, FileSpreadsheet, FileText, Presentation, ShieldCheck, GitBranch, Archive, CircleHelp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { familyColor, getResource } from '../data';
import type { Authority, Format, SourceRef } from '../domain/types';

export function SourceDot({ resourceId, size = 8 }: { resourceId: string; size?: number }) {
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: familyColor(resourceId) }} />;
}

const AUTH: Record<Authority, { label: string; cls: string; Icon: typeof ShieldCheck; tip: string }> = {
  authoritative: { label: 'Authoritative', cls: 'bg-auth-soft text-auth border-auth/20', Icon: ShieldCheck, tip: 'Marked by Better Work as the approved global version' },
  adaptation: { label: 'Adaptation', cls: 'bg-adapt-soft text-adapt border-adapt/20', Icon: GitBranch, tip: 'Country or audience adaptation linked to its authoritative parent' },
  superseded: { label: 'Superseded', cls: 'bg-ink/5 text-muted border-ink/10', Icon: Archive, tip: 'Older version, replaced by a newer one; hidden from recommendations' },
  unreviewed: { label: 'Not yet reviewed', cls: 'bg-amber-50 text-amber-800 border-amber-200', Icon: CircleHelp, tip: 'Awaiting curator review' },
};

export function AuthorityBadge({ authority, compact }: { authority: Authority; compact?: boolean }) {
  const a = AUTH[authority];
  return (
    <span title={a.tip} className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${a.cls}`}>
      <a.Icon size={12} strokeWidth={2.4} aria-hidden />
      {!compact && a.label}
      {compact && <span className="sr-only">{a.label}</span>}
    </span>
  );
}

const FORMAT: Record<Format, { Icon: typeof FileText; label: string; cls: string }> = {
  docx: { Icon: FileText, label: 'Word', cls: 'text-[#1F4FA3]' },
  pdf: { Icon: FileText, label: 'PDF', cls: 'text-[#B91C1C]' },
  pptx: { Icon: Presentation, label: 'PowerPoint', cls: 'text-[#C2410C]' },
  xlsx: { Icon: FileSpreadsheet, label: 'Excel', cls: 'text-[#15803D]' },
};

export function FormatBadge({ format }: { format: Format }) {
  const f = FORMAT[format];
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
      <f.Icon size={13} className={f.cls} aria-hidden />
      {f.label}
    </span>
  );
}

export function Minutes({ m, className = '' }: { m: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${className}`}>
      <Clock size={12} aria-hidden />
      {m === 0 ? 'no extra time' : `${m} min`}
    </span>
  );
}

export function SourceChip({ src, onClick, active }: { src: SourceRef; onClick?: () => void; active?: boolean }) {
  const r = getResource(src.resourceId);
  if (!r) return <span className="chip text-bad">Missing source</span>;
  const inner = (
    <>
      <SourceDot resourceId={r.id} />
      <span className="max-w-[11rem] truncate sm:max-w-[16rem]">{r.title}</span>
      <span className="text-muted">· {src.locator}</span>
    </>
  );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={`chip cursor-pointer transition hover:border-ink/30 ${active ? 'border-ink/40 ring-2 ring-ink/10' : ''}`}>
        {inner}
      </button>
    );
  return (
    <Link to={`/library/${r.id}?at=${encodeURIComponent(src.locator)}`} className="chip hover:border-ink/30">
      {inner}
    </Link>
  );
}

export function SimBadge({ className = '', compact }: { className?: string; compact?: boolean }) {
  return (
    <span title="All content is synthetic and all AI behaviour is simulated" className={`whitespace-nowrap inline-flex items-center gap-1.5 rounded-full border border-dashed border-ink/20 bg-white/70 px-2.5 py-1 text-[11px] font-medium text-ink-2 ${className}`}>
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
      </span>
      {compact ? 'Simulated demo' : 'Simulated demo · synthetic content'}
    </span>
  );
}

export function StatusPill({ status }: { status: 'draft' | 'reviewed' | 'exported' }) {
  const map = {
    draft: { cls: 'bg-ink/5 text-ink-2', Icon: CircleDashed, label: 'Draft' },
    reviewed: { cls: 'bg-auth-soft text-auth', Icon: CheckCircle2, label: 'Reviewed by you' },
    exported: { cls: 'bg-brand-soft text-brand', Icon: CheckCircle2, label: 'Exported' },
  }[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${map.cls}`}>
      <map.Icon size={12} aria-hidden />
      {map.label}
    </span>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-8">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="display text-4xl leading-[1.05] text-ink sm:text-5xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-2">{children}</div>}
    </header>
  );
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
