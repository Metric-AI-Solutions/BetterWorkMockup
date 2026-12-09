import { getComponent, getResource } from '../data';
import { clusterLabel, audienceLabel } from '../data/taxonomy';
import { sortByTeachingOrder } from './recommend';
import type { AdaptationId, Block, Component, Draft, Need, SourceRef } from './types';

export const sourceOf = (c: Component): SourceRef => ({ resourceId: c.resourceId, componentId: c.id, locator: c.locator });

export const blockFromComponent = (c: Component, id = `b-${c.id}`): Block => ({
  id,
  componentId: c.id,
  title: c.title,
  kind: c.kind,
  minutes: c.minutes,
  text: c.text,
  notes: c.notes,
  sources: [sourceOf(c)],
  visualId: c.visualId,
  origin: 'source',
  genderTags: c.genderTags ? [...c.genderTags] : undefined,
  tags: [...c.tags],
});

export const totalMinutes = (blocks: Block[]) => blocks.reduce((sum, b) => sum + (b.minutes || 0), 0);

export function sessionTitle(need: Need) {
  const hours = need.minutes >= 60 && need.minutes % 60 === 0 ? `${need.minutes / 60}-hour` : `${need.minutes}-minute`;
  const topics: Record<string, string> = {
    harassment: 'Preventing sexual harassment',
    osh: 'Working safely',
    evaluation: 'Evaluating our workshops',
    communication: 'Respectful communication',
  };
  const topic = topics[need.cluster ?? ''] ?? clusterLabel(need.cluster);
  return `${topic}: a ${hours} session for ${audienceLabel(need.audience).toLowerCase()}`;
}

/** Selects and orders approved components; writes only the connecting structure. */
export function assemble(need: Need, componentIds: string[], id: string, now = new Date().toISOString()): Draft {
  const ordered = sortByTeachingOrder(componentIds, need);
  const blocks = ordered.map((cid) => getComponent(cid)).filter((c): c is Component => !!c).map((c) => blockFromComponent(c));
  const objectives: string[] = [];
  for (const cid of ordered) for (const o of getComponent(cid)?.objectives ?? []) if (!objectives.includes(o)) objectives.push(o);

  return {
    id,
    title: sessionTitle(need),
    need,
    objectives,
    blocks,
    suggestions: [],
    checks: [],
    lensRun: false,
    reviewStale: false,
    status: 'draft',
    humanConfirmed: false,
    log: [{ at: now, text: `Assembled from ${blocks.length} components across ${new Set(blocks.map((b) => b.sources[0]?.resourceId)).size} resources` }],
    createdAt: now,
    updatedAt: now,
  };
}

export interface AdaptationPreview {
  id: AdaptationId;
  label: string;
  changes: { blockId: string; title: string; before: string; after: string; beforeMinutes: number; afterMinutes: number; note: string }[];
  newTarget?: number;
  unsupported?: string;
}

export const ADAPTATIONS: { id: AdaptationId; label: string; hint: string }[] = [
  { id: 'simplify', label: 'Simplify handouts for low-literacy readers', hint: 'Shorter sentences, icons, one idea per line' },
  { id: 'shorten', label: 'Shorten the session', hint: 'Trim activities to their shortest approved version' },
  { id: 'visual', label: 'Make it more visual', hint: 'Attach approved illustrations where they exist' },
];

/** Maps a plain-words request to a supported adaptation. */
export function interpretRequest(text: string): AdaptationId | null {
  const t = text.toLowerCase();
  if (/simpl|literacy|easier|plain|read/.test(t)) return 'simplify';
  if (/short|minute|faster|less time|cut|90|hour/.test(t)) return 'shorten';
  if (/visual|picture|image|illustrat|icon|comic/.test(t)) return 'visual';
  return null;
}

export function previewAdaptation(draft: Draft, id: AdaptationId): AdaptationPreview {
  const label = ADAPTATIONS.find((a) => a.id === id)!.label;
  const changes: AdaptationPreview['changes'] = [];
  const total = totalMinutes(draft.blocks);
  const goal = id === 'shorten' ? Math.max(30, Math.round((draft.need.minutes * 0.75) / 15) * 15) : undefined;
  let saved = 0;

  for (const b of draft.blocks) {
    if (!b.componentId || b.userEdited) continue;
    if (b.adaptations?.includes(id)) continue;
    const alt = getComponent(b.componentId)?.alternates?.[id];
    if (!alt) continue;
    if (id === 'shorten' && goal !== undefined && total - saved <= goal) break;
    const afterMinutes = alt.minutes ?? b.minutes;
    if (id === 'shorten' && afterMinutes >= b.minutes) continue;
    saved += b.minutes - afterMinutes;
    changes.push({ blockId: b.id, title: b.title, before: b.text, after: alt.text, beforeMinutes: b.minutes, afterMinutes, note: alt.note });
  }

  if (!changes.length) {
    return {
      id,
      label,
      changes,
      unsupported:
        id === 'shorten'
          ? 'None of the blocks in this plan have a shorter approved version. You can edit timings by hand.'
          : 'No approved alternative versions exist for the blocks in this plan. You can edit the text yourself; it will be marked as your own wording.',
    };
  }
  return { id, label, changes, newTarget: goal };
}

export function applyAdaptation(draft: Draft, preview: AdaptationPreview): Draft {
  const byId = new Map(preview.changes.map((c) => [c.blockId, c]));
  const blocks = draft.blocks.map((b) => {
    const ch = byId.get(b.id);
    if (!ch) return b;
    const alt = getComponent(b.componentId!)?.alternates?.[preview.id];
    return {
      ...b,
      text: ch.after,
      minutes: ch.afterMinutes,
      visualId: alt?.visualId ?? b.visualId,
      origin: b.origin === 'source' ? ('adapted' as const) : b.origin,
      adaptations: [...(b.adaptations ?? []), preview.id],
    };
  });
  return {
    ...draft,
    blocks,
    need: preview.newTarget ? { ...draft.need, minutes: preview.newTarget } : draft.need,
    reviewStale: draft.lensRun ? true : draft.reviewStale,
    status: 'draft',
    log: [...draft.log, { at: new Date().toISOString(), text: `Applied "${preview.label}" to ${preview.changes.length} block(s)` }],
  };
}

export interface QualityCheck {
  id: string;
  label: string;
  status: 'ok' | 'warn' | 'error';
  detail: string;
}

/** Rule-based checks on the current draft. They do not judge factual accuracy. */
export function qualityChecks(draft: Draft): QualityCheck[] {
  const total = totalMinutes(draft.blocks);
  const target = draft.need.minutes;
  const diff = total - target;
  const checks: QualityCheck[] = [];

  checks.push({
    id: 'duration',
    label: 'Duration',
    status: Math.abs(diff) <= 5 ? 'ok' : 'warn',
    detail: diff === 0 ? `Exactly ${target} minutes.` : diff > 0 ? `${total} min planned: ${diff} min over the ${target}-minute target.` : `${total} min planned: ${-diff} min under the ${target}-minute target.`,
  });

  const coveredObjectives = draft.objectives.filter((o) =>
    draft.blocks.some((b) => b.componentId && getComponent(b.componentId)?.objectives?.includes(o)),
  );
  const uncovered = draft.objectives.length - coveredObjectives.length;
  checks.push({
    id: 'objectives',
    label: 'Objectives covered',
    status: draft.objectives.length === 0 ? 'error' : uncovered ? 'warn' : 'ok',
    detail: draft.objectives.length === 0 ? 'No learning objectives. Add at least one.' : uncovered ? `${uncovered} objective(s) no longer covered by any block.` : `All ${draft.objectives.length} objectives are covered by at least one block.`,
  });

  const broken = draft.blocks.filter((b) => b.origin !== 'user' && !b.sources.every((s) => getResource(s.resourceId) && getComponent(s.componentId)));
  const own = draft.blocks.filter((b) => b.origin === 'user' || b.userEdited).length;
  checks.push({
    id: 'sources',
    label: 'Source traceability',
    status: broken.length ? 'error' : 'ok',
    detail: broken.length ? `${broken.length} block(s) have a broken source link.` : `Every sourced block links to an approved page${own ? `; ${own} block(s) contain your own wording and are marked as such` : ''}.`,
  });

  const empty = draft.blocks.filter((b) => !b.text.trim() || !b.title.trim());
  checks.push({
    id: 'content',
    label: 'Required content',
    status: !draft.blocks.length || empty.length || !draft.title.trim() ? 'error' : 'ok',
    detail: !draft.blocks.length ? 'The plan has no blocks.' : empty.length ? `${empty.length} block(s) have no title or text.` : !draft.title.trim() ? 'The session needs a title.' : 'Title, objectives and every block have content.',
  });

  const pending = draft.suggestions.filter((s) => s.status === 'pending').length;
  checks.push({
    id: 'gender',
    label: 'Gender check',
    status: !draft.lensRun || draft.reviewStale ? 'warn' : pending ? 'warn' : 'ok',
    detail: !draft.lensRun ? 'Not run yet.' : draft.reviewStale ? 'Content changed since the last check. Re-run it.' : pending ? `${pending} suggestion(s) awaiting your decision.` : 'Run on the current content; every suggestion decided.',
  });

  return checks;
}

export const blockingIssues = (draft: Draft) => qualityChecks(draft).filter((c) => c.status === 'error');
