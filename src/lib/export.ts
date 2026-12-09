import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { visualToPng } from '../components/Visual';
import { VISUALS, familyColor, getResource } from '../data';
import { audienceLabel, KIND_LABEL } from '../data/taxonomy';
import { totalMinutes } from '../domain/session';
import type { Block, Draft } from '../domain/types';

export const DISCLAIMER = 'Smart Toolbox demo by Metric AI Lab — synthetic materials; not official Better Work guidance.';

const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function schedule(blocks: Block[]) {
  let t = 0;
  return blocks.map((b) => {
    const start = t;
    t += b.minutes;
    return { block: b, start, end: t, label: `${clock(start)}–${clock(t)}` };
  });
}

const sourceLabel = (b: Block) =>
  b.sources
    .map((s) => {
      const r = getResource(s.resourceId);
      return r ? `${r.id} ${r.title}, ${s.locator}` : `${s.resourceId} (missing)`;
    })
    .join('; ');

const fileBase = (d: Draft) =>
  d.title
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'session';

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function usedSources(d: Draft) {
  const map = new Map<string, Set<string>>();
  for (const b of d.blocks) for (const s of b.sources) map.set(s.resourceId, (map.get(s.resourceId) ?? new Set()).add(s.locator));
  return [...map.entries()].map(([id, locs]) => ({ r: getResource(id)!, locators: [...locs] })).filter((x) => x.r);
}

const cell = (text: string, opts: { bold?: boolean; shade?: string; width?: number } = {}) =>
  new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.PERCENTAGE } : undefined,
    shading: opts.shade ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.shade } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text, bold: opts.bold, size: 18 })] })],
  });

export async function exportDocx(d: Draft): Promise<string> {
  const sched = schedule(d.blocks);
  const children: (Paragraph | Table)[] = [];

  children.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(d.title)] }));
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `Facilitator guide · ${audienceLabel(d.need.audience)} · ${d.need.groupSize} participants · ${totalMinutes(d.blocks)} minutes${d.need.country ? ` · ${d.need.country}` : ''}`,
          color: '6B7489',
        }),
      ],
    }),
  );
  children.push(new Paragraph({ children: [new TextRun({ text: DISCLAIMER, italics: true, color: 'B45309', size: 18 })], spacing: { after: 240 } }));

  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Learning objectives')] }));
  for (const o of d.objectives) children.push(new Paragraph({ text: o, bullet: { level: 0 } }));

  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Session at a glance')] }));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: ['Time', 'Section', 'Min', 'Source'].map((h) => cell(h, { bold: true, shade: 'EFECE4' })) }),
        ...sched.map(
          (s) =>
            new TableRow({
              children: [
                cell(s.label, { width: 12 }),
                cell(s.block.title, { width: 40 }),
                cell(String(s.block.minutes), { width: 8 }),
                cell(s.block.origin === 'user' ? 'Your own section' : s.block.sources.map((x) => `${x.resourceId} ${x.locator}`).join(', '), { width: 40 }),
              ],
            }),
        ),
      ],
    }),
  );

  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Session plan')] }));
  for (const s of sched) {
    const b = s.block;
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        children: [new TextRun(`${s.label}  ${b.title}`), new TextRun({ text: `  (${b.minutes} min · ${KIND_LABEL[b.kind]})`, color: '6B7489', size: 20 })],
      }),
    );
    for (const para of b.text.split(/\n\n+/)) {
      const lines = para.split('\n');
      for (const line of lines) {
        const bullet = line.trim().startsWith('•');
        children.push(new Paragraph({ text: bullet ? line.replace(/^\s*•\s*/, '') : line, bullet: bullet ? { level: 0 } : undefined, spacing: { after: 80 } }));
      }
    }
    if (b.notes) children.push(new Paragraph({ children: [new TextRun({ text: `Facilitator note: ${b.notes}`, italics: true })] }));
    if (b.visualId) {
      try {
        const png = await visualToPng(b.visualId);
        if (png)
          children.push(
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new ImageRun({ type: 'png', data: png.bytes, transformation: { width: 360, height: 270 }, altText: { name: b.visualId, title: VISUALS[b.visualId].caption, description: VISUALS[b.visualId].alt } })],
            }),
          );
      } catch {
        children.push(new Paragraph({ children: [new TextRun({ text: `[Illustration: ${VISUALS[b.visualId]?.caption}]`, italics: true })] }));
      }
    }
    const provenance: string[] = [];
    if (b.origin !== 'user') provenance.push(`Source: ${sourceLabel(b)}`);
    if (b.origin === 'gender') provenance.push('Added by the gender check and accepted by you.');
    if (b.adaptations?.includes('gender')) provenance.push('Includes a gender-check addition you accepted.');
    if (b.adaptations?.some((a) => a !== 'gender')) provenance.push(`Adapted using approved alternative versions (${b.adaptations.filter((a) => a !== 'gender').join(', ')}).`);
    if (b.origin === 'user' || b.userEdited) provenance.push('Contains your own wording, which is not taken from a source.');
    children.push(new Paragraph({ children: [new TextRun({ text: provenance.join(' '), size: 16, color: '6B7489' })], spacing: { after: 200 }, border: { top: { style: BorderStyle.SINGLE, size: 2, color: 'E3DFD5', space: 4 } } }));
  }

  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Appendix A — Sources')] }));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({ tableHeader: true, children: ['ID', 'Resource', 'Version', 'Status', 'Pages used'].map((h) => cell(h, { bold: true, shade: 'EFECE4' })) }),
        ...usedSources(d).map(
          ({ r, locators }) =>
            new TableRow({ children: [cell(r.id), cell(`${r.title} (${r.packageName})`), cell(`${r.country} v${r.version}`), cell(r.authority), cell(locators.join(', '))] }),
        ),
      ],
    }),
  );

  children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Appendix B — Review record')] }));
  children.push(new Paragraph({ text: `Status: ${d.status === 'draft' ? 'Draft' : 'Reviewed by the user'}${d.humanConfirmed ? ' (human review confirmed)' : ''}. This record does not mean ILO or Better Work approval.` }));
  for (const s of d.suggestions) {
    children.push(
      new Paragraph({
        bullet: { level: 0 },
        text: `Gender check · ${s.title}: ${s.status}${s.rejectReason ? ` (${s.rejectReason})` : ''} — source ${s.source.resourceId} ${s.source.locator}`,
      }),
    );
  }
  for (const c of d.checks.filter((c) => c.status === 'gap')) children.push(new Paragraph({ bullet: { level: 0 }, text: `Library gap: ${c.detail}` }));

  const doc = new Document({
    creator: 'Metric AI Lab — Smart Toolbox demo',
    title: d.title,
    description: DISCLAIMER,
    styles: {
      default: { document: { run: { font: 'Calibri', size: 21 } } },
    },
    sections: [
      {
        footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: DISCLAIMER, size: 16, color: '6B7489' })] })] }) },
        children,
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  const name = `${fileBase(d)}.docx`;
  download(blob, name);
  return name;
}

export async function exportPptx(d: Draft): Promise<string> {
  const { default: PptxGenJS } = await import('pptxgenjs');
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.title = d.title;
  const INK = '14213D';
  const MUTED = '6B7489';
  const footer = (s: ReturnType<typeof pptx.addSlide>) => s.addText(DISCLAIMER, { x: 0.5, y: 7.05, w: 12.3, h: 0.3, fontSize: 9, color: MUTED });

  const title = pptx.addSlide();
  title.background = { color: 'F6F4EF' };
  title.addText(d.title, { x: 0.7, y: 2.2, w: 11.5, h: 1.6, fontSize: 40, color: INK, fontFace: 'Georgia' });
  title.addText(`${audienceLabel(d.need.audience)} · ${d.need.groupSize} participants · ${totalMinutes(d.blocks)} minutes`, { x: 0.7, y: 3.9, w: 11, h: 0.5, fontSize: 16, color: MUTED });
  footer(title);

  const agenda = pptx.addSlide();
  agenda.addText('Agenda', { x: 0.5, y: 0.4, w: 12, h: 0.7, fontSize: 28, color: INK, fontFace: 'Georgia' });
  agenda.addTable(
    [
      [{ text: 'Time', options: { bold: true, fill: { color: 'EFECE4' } } }, { text: 'Section', options: { bold: true, fill: { color: 'EFECE4' } } }, { text: 'Min', options: { bold: true, fill: { color: 'EFECE4' } } }],
      ...schedule(d.blocks).map((s) => [{ text: s.label }, { text: s.block.title }, { text: String(s.block.minutes) }]),
    ],
    { x: 0.5, y: 1.3, w: 12.3, colW: [1.6, 9.5, 1.2], fontSize: 13, color: INK, border: { type: 'solid', color: 'E3DFD5', pt: 0.5 } },
  );
  footer(agenda);

  for (const s of schedule(d.blocks)) {
    const b = s.block;
    const slide = pptx.addSlide();
    const color = b.origin === 'user' ? '94A3B8' : familyColor(b.sources[0]?.resourceId ?? '').replace('#', '');
    slide.addShape('rect', { x: 0, y: 0, w: 13.33, h: 0.12, fill: { color } });
    slide.addText(`${s.label} · ${b.minutes} min · ${KIND_LABEL[b.kind]}`, { x: 0.5, y: 0.35, w: 8, h: 0.4, fontSize: 12, color: MUTED });
    slide.addText(b.title, { x: 0.5, y: 0.75, w: 12.3, h: 0.9, fontSize: 28, color: INK, fontFace: 'Georgia' });
    const textW = b.visualId ? 7.2 : 12.3;
    slide.addText(b.text.length > 900 ? `${b.text.slice(0, 900)}…` : b.text, { x: 0.5, y: 1.8, w: textW, h: 4.6, fontSize: 15, color: INK, valign: 'top', paraSpaceAfter: 6 });
    if (b.visualId) {
      try {
        const png = await visualToPng(b.visualId);
        if (png) slide.addImage({ data: png.data, x: 8.0, y: 1.8, w: 4.8, h: 3.6, altText: VISUALS[b.visualId].alt });
      } catch {
        /* illustration skipped */
      }
    }
    slide.addText(b.origin === 'user' ? 'Your own section (not from a source)' : `Source: ${sourceLabel(b)}`, { x: 0.5, y: 6.55, w: 12.3, h: 0.4, fontSize: 10, color: MUTED });
    footer(slide);
  }

  const src = pptx.addSlide();
  src.addText('Sources', { x: 0.5, y: 0.4, w: 12, h: 0.7, fontSize: 28, color: INK, fontFace: 'Georgia' });
  src.addTable(
    [
      ['ID', 'Resource', 'Status', 'Pages'].map((t) => ({ text: t, options: { bold: true, fill: { color: 'EFECE4' } } })),
      ...usedSources(d).map(({ r, locators }) => [{ text: r.id }, { text: r.title }, { text: r.authority }, { text: locators.join(', ') }]),
    ],
    { x: 0.5, y: 1.3, w: 12.3, colW: [0.8, 7.5, 1.8, 2.2], fontSize: 12, color: INK, border: { type: 'solid', color: 'E3DFD5', pt: 0.5 } },
  );
  footer(src);

  const name = `${fileBase(d)}.pptx`;
  await pptx.writeFile({ fileName: name });
  return name;
}
