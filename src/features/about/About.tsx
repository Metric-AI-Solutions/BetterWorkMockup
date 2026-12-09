import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, Database, FileCog, Filter, Lock, MessagesSquare, Network, RotateCcw, ScanEye, Search, ServerCog, ShieldCheck, Sparkles, UserCheck, Wand2, Download, Activity, Code2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../app/store';
import { PageHeader } from '../../components/ui';

type Node = { id: string; label: string; sub: string; Icon: typeof Database; detail: string; demo: string; tone?: 'lens' };

const INGEST: Node[] = [
  { id: 'blob', label: 'Blob Storage', sub: 'Source files', Icon: Database, detail: 'Word, PowerPoint, PDF and Excel files from Better Work’s corpus, stored in Better Work’s own Azure subscription.', demo: 'Not in the demo: 17 synthetic resources are bundled with the page.' },
  { id: 'parse', label: 'Document AI', sub: 'Layout-aware parsing', Icon: FileCog, detail: 'Azure AI Document Intelligence and open-source Office converters, run as Azure Functions, keep headings, tables, images and captions together. Files that cannot be processed are logged with a reason.', demo: 'Not in the demo: pages are pre-written.' },
  { id: 'vlm', label: 'Vision model', sub: 'Image descriptions', Icon: ScanEye, detail: 'A vision-capable model describes each meaningful illustration, so visual exercises can be found by what they show and reused with the original image.', demo: 'Simulated: image descriptions are hand-written; search uses them (try “blocked exit”).' },
  { id: 'store', label: 'Component store', sub: 'PostgreSQL + AI Search', Icon: Network, detail: 'Packages → resources → components, with metadata, authoritative/adaptation links and curator decisions in PostgreSQL. Azure AI Search provides hybrid vector and keyword retrieval.', demo: 'Simulated: typed fixtures and a keyword + synonym search.' },
];

const SERVE: Node[] = [
  { id: 'ask', label: 'Guided questions', sub: 'Config, not code', Icon: MessagesSquare, detail: 'A question flow per user profile, built from Better Work’s compliance clusters and Discovery interviews. Stored as configuration so it can change without a developer.', demo: 'Working: the six-step flow and live funnel.' },
  { id: 'retrieve', label: 'Hybrid retrieval', sub: 'Rank + explain', Icon: Search, detail: 'Semantic + keyword + metadata filters, re-ranked and grouped by package and authoritative version. Each result says why it matched.', demo: 'Simulated: deterministic scoring with real explanations.' },
  { id: 'assemble', label: 'Grounded assembly', sub: 'Azure AI Foundry', Icon: Wand2, detail: 'Selects and orders approved components, then writes only connecting material and requested adaptations. A second check compares each section with its sources. Model-agnostic: one interface, models switch by configuration.', demo: 'Simulated: assembly and adaptations use hand-authored alternative versions.' },
  { id: 'lens', label: 'Gender lens', sub: 'Default on every output', Icon: Sparkles, detail: 'Applies a checklist co-designed with Better Work’s gender specialists: representation, stereotypes, language, safety and confidentiality, participation and topic-specific risks. Proposes approved content only where relevant.', demo: 'Simulated: six rule-based checks over the synthetic gender guidance.', tone: 'lens' },
  { id: 'review', label: 'Human review', sub: 'Accept, edit, reject', Icon: UserCheck, detail: 'Users see the source of every section, edit freely, decide on each suggestion and confirm before export. Their own wording is never shown as source text.', demo: 'Working.' },
  { id: 'export', label: 'Export', sub: 'Word · PowerPoint · PDF', Icon: Download, detail: 'Exports use Better Work’s templates (replaceable configuration), with real heading styles and alt text.', demo: 'Working: real .docx and .pptx files are generated in your browser.' },
];

const PLATFORM = [
  { Icon: Lock, label: 'Entra ID SSO · RBAC' },
  { Icon: ShieldCheck, label: 'Key Vault · private networking' },
  { Icon: Activity, label: 'Monitor · audit logs' },
  { Icon: ServerCog, label: 'Container Apps · IaC (Bicep/Terraform)' },
  { Icon: Code2, label: 'REST API · ready for ASTRA' },
];

function Lane({ title, nodes, active, setActive }: { title: string; nodes: Node[]; active: string; setActive: (id: string) => void }) {
  return (
    <div>
      <p className="eyebrow mb-3">{title}</p>
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
        {nodes.map((n, i) => (
          <div key={n.id} className="flex flex-col items-center gap-2 md:flex-1 md:flex-row">
            <button
              onClick={() => setActive(n.id)}
              aria-pressed={active === n.id}
              className={`w-full flex-1 rounded-2xl border p-3.5 text-left transition md:min-h-[108px] ${
                active === n.id ? (n.tone === 'lens' ? 'border-lens bg-lens text-white shadow-lift' : 'border-ink bg-ink text-white shadow-lift') : n.tone === 'lens' ? 'border-lens/30 bg-lens-soft hover:border-lens' : 'border-line bg-white hover:border-ink/30'
              }`}
            >
              <n.Icon size={18} className={active === n.id ? 'text-white' : n.tone === 'lens' ? 'text-lens' : 'text-ink-2'} />
              <p className="mt-2 text-[13px] font-semibold leading-tight">{n.label}</p>
              <p className={`text-[11px] ${active === n.id ? 'text-white/70' : 'text-muted'}`}>{n.sub}</p>
            </button>
            {i < nodes.length - 1 && <ChevronRight size={16} className="shrink-0 rotate-90 text-muted md:rotate-0" aria-hidden />}
          </div>
        ))}
      </div>
    </div>
  );
}

const HYPOTHESES = [
  { n: 'H1', title: 'Knowledge management', claim: 'Users find the right material faster, with clear authoritative versions.', see: 'Library, version families, duplicates, image search, curator queue', to: '/library' },
  { n: 'H2', title: 'Assembly & adaptation', claim: 'Components from different packages combine into a usable, traceable output.', see: 'Guided questions → Find → Build → Sources → change requests → export', to: '/clarify' },
  { n: 'H3', title: 'Gender mainstreaming', claim: 'Gender becomes a default part of every output, relevant rather than generic.', see: 'Gender lens on all three scenarios, including “nothing to add” and “library gap”', to: '/session/demo-sokha?panel=lens' },
];

const REALITY: [string, string][] = [
  ['Content', 'Synthetic sample resources written for this demo. Not Better Work or ILO material.'],
  ['AI', 'No model is called. Search, ranking, assembly, adaptations and the gender lens are deterministic rules over the sample content.'],
  ['Data', 'Nothing leaves your browser. Drafts are saved in local storage only.'],
  ['Security', 'No sign-in, roles or infrastructure. The architecture above is the proposal, not this page.'],
  ['Exports', 'Real: Word and PowerPoint files are generated in your browser; PDF via print.'],
];

export function About() {
  const [active, setActive] = useState('lens');
  const node = [...INGEST, ...SERVE].find((n) => n.id === active)!;
  const reset = useStore((s) => s.resetDemo);
  const [confirm, setConfirm] = useState(false);
  const nav = useNavigate();

  return (
    <div className="space-y-20">
      <PageHeader eyebrow="About this demonstrator" title={<>A tender mockup, <span className="italic text-brand">not the prototype</span></>}>
        This page shows how the proposed Smart Toolbox would work, using synthetic content and simulated AI. The functional prototype would be built in six months on
        Better Work’s own Azure subscription, on 30–50 real resource packages.
      </PageHeader>

      <section aria-labelledby="arch">
        <h2 id="arch" className="display text-4xl">
          Proposed architecture
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">Click any part to see what it does in the real system and what this demo does instead.</p>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="paper-texture space-y-8 rounded-3xl border border-line bg-white/50 p-5 sm:p-8">
            <Lane title="Ingest · once per document" nodes={INGEST} active={active} setActive={setActive} />
            <div className="flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-line-2" />
              <Filter size={14} /> components feed every request
              <span className="h-px flex-1 bg-line-2" />
            </div>
            <Lane title="Serve · every request" nodes={SERVE} active={active} setActive={setActive} />
            <div>
              <p className="eyebrow mb-3">Platform · in Better Work’s Azure subscription</p>
              <div className="flex flex-wrap gap-2">
                {PLATFORM.map((p) => (
                  <span key={p.label} className="chip py-1.5">
                    <p.Icon size={13} /> {p.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.aside key={node.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="card self-start p-6 lg:sticky lg:top-24">
              <node.Icon className={node.tone === 'lens' ? 'text-lens' : 'text-ink'} />
              <h3 className="mt-3 text-lg font-semibold">{node.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">{node.detail}</p>
              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                <strong>In this demo:</strong> {node.demo}
              </p>
            </motion.aside>
          </AnimatePresence>
        </div>
      </section>

      <section aria-labelledby="hyp">
        <h2 id="hyp" className="display text-4xl">
          The three hypotheses, and where to see them
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {HYPOTHESES.map((h) => (
            <button key={h.n} onClick={() => nav(h.to)} className="card group p-6 text-left transition hover:-translate-y-0.5 hover:shadow-lift">
              <span className="display text-4xl text-ink/20">{h.n}</span>
              <p className="mt-2 font-semibold">{h.title}</p>
              <p className="mt-1 text-sm text-ink-2">{h.claim}</p>
              <p className="mt-4 text-xs text-muted">See it in: {h.see}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                Open <ChevronRight size={14} className="transition group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="real" className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <h2 id="real" className="display text-4xl">
            What is real, what is simulated
          </h2>
          <dl className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {REALITY.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                <dt className="text-sm font-semibold">{k}</dt>
                <dd className="text-sm text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="card self-start p-6">
          <p className="font-semibold">Reset the demo</p>
          <p className="mt-1 text-sm text-ink-2">Clears drafts, usage and decisions saved by this demo in your browser. Nothing else is touched.</p>
          {confirm ? (
            <div className="mt-4 flex gap-2">
              <button
                className="btn btn-sm bg-bad text-white"
                onClick={() => {
                  reset();
                  setConfirm(false);
                  nav('/');
                }}
              >
                Yes, reset
              </button>
              <button className="btn-ghost btn-sm" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="btn-outline btn-sm mt-4" onClick={() => setConfirm(true)}>
              <RotateCcw size={14} /> Reset demo
            </button>
          )}
          <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
            Concept demonstrator by Metric for ILO RFP/426/2026/SAD/ROAP. Not endorsed by the ILO, IFC or Better Work.
          </p>
        </div>
      </section>
    </div>
  );
}
