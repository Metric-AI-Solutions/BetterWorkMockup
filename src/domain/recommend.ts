import { COMPONENTS, getResource } from '../data';
import { KIND_ORDER } from '../data/taxonomy';
import type { Component, Kind, Need, Resource } from './types';

export interface FunnelStage {
  key: string;
  label: string;
  count: number;
  active: boolean;
}

const eligibleByCluster = (c: Component, need: Need) => !need.cluster || c.clusters.includes(need.cluster);
const eligibleByAudience = (c: Component, need: Need) => !need.audience || c.audiences.includes(need.audience);
const eligibleByTime = (c: Component, need: Need) =>
  c.minutes <= need.minutes && !(need.firstSession && c.level === 'advanced');
const notSuperseded = (c: Component) => getResource(c.resourceId)?.authority !== 'superseded';
/** Gender guidance is applied by the gender lens, not offered as a regular result. */
const notLensOnly = (c: Component) => getResource(c.resourceId)?.id !== 'R06';

/** The "narrowing funnel": how many components remain after each answer. */
export function funnel(need: Need): FunnelStage[] {
  const all = COMPONENTS;
  const s1 = all.filter((c) => eligibleByCluster(c, need));
  const s2 = s1.filter((c) => eligibleByAudience(c, need));
  const s3 = s2.filter((c) => eligibleByTime(c, need));
  const s4 = s3.filter((c) => notSuperseded(c) && notLensOnly(c));
  return [
    { key: 'all', label: 'Components in library', count: all.length, active: true },
    { key: 'cluster', label: 'Match the topic', count: s1.length, active: !!need.cluster },
    { key: 'audience', label: 'Suit the audience', count: s2.length, active: !!need.audience },
    { key: 'time', label: 'Fit duration & level', count: s3.length, active: !!need.cluster && !!need.audience },
    { key: 'current', label: 'Current, approved versions', count: s4.length, active: !!need.cluster && !!need.audience },
  ];
}

export interface Reason {
  label: string;
  ok: boolean;
}

export interface ScoredComponent {
  component: Component;
  resource: Resource;
  score: number;
  reasons: Reason[];
}

export function scoreComponent(c: Component, need: Need): ScoredComponent | null {
  const r = getResource(c.resourceId);
  if (!r) return null;
  if (!eligibleByCluster(c, need) || !notSuperseded(c) || !notLensOnly(c)) return null;
  if (c.minutes > need.minutes) return null;

  let score = 3;
  const reasons: Reason[] = [{ label: 'Topic', ok: true }];

  const audienceOk = eligibleByAudience(c, need);
  score += audienceOk ? 3 : -2;
  reasons.push({ label: 'Audience', ok: audienceOk });

  const levelOk = !(need.firstSession && c.level === 'advanced');
  if (!levelOk) score -= 3;
  reasons.push({ label: need.firstSession ? 'First session' : 'Level', ok: levelOk });

  if (need.country && r.country === need.country) {
    score += 2.5;
    reasons.push({ label: `${need.country} adaptation`, ok: true });
  }
  if (r.authority === 'authoritative') score += 1;
  if (r.authority === 'unreviewed') score -= 1.5;

  if (need.literacy !== 'standard') {
    const visualFit = !!c.visualId || c.tags.includes('low literacy') || c.tags.includes('pictures');
    if (visualFit) {
      score += 2;
      reasons.push({ label: 'Works for mixed literacy', ok: true });
    }
  }
  if (need.context.includes('recent-complaints') && c.tags.some((t) => ['complaint', 'referral', 'supervisor responsibilities'].includes(t))) {
    score += 1.5;
    reasons.push({ label: 'Recent complaints', ok: true });
  }
  if (need.context.includes('new-supervisors') && c.tags.includes('supervisor responsibilities')) score += 1;

  return { component: c, resource: r, score, reasons };
}

export function rankComponents(need: Need): ScoredComponent[] {
  return COMPONENTS.map((c) => scoreComponent(c, need))
    .filter((s): s is ScoredComponent => !!s)
    .sort((a, b) => b.score - a.score || a.component.id.localeCompare(b.component.id));
}

/** Session templates: which kinds of component a well-formed session contains, in teaching order. */
const TEMPLATES: Record<string, Kind[]> = {
  harassment: ['opening', 'input', 'case', 'case', 'practice', 'handout', 'visual', 'close'],
  osh: ['opening', 'practice', 'discussion', 'practice', 'evaluation'],
  communication: ['opening', 'input', 'practice', 'discussion', 'close'],
  default: ['opening', 'input', 'practice', 'discussion', 'evaluation', 'close'],
};

/** Picks a coherent recommended set that fits the time available. Never pads to fill time. */
export function recommendedSet(need: Need): string[] {
  const ranked = rankComponents(need).filter((s) => s.reasons.every((r) => r.ok));
  const template = TEMPLATES[need.cluster ?? ''] ?? TEMPLATES.default;
  const chosen: string[] = [];
  let remaining = need.minutes;
  for (const kind of template) {
    const pick = ranked.find((s) => s.component.kind === kind && !chosen.includes(s.component.id) && s.component.minutes <= remaining);
    if (pick) {
      chosen.push(pick.component.id);
      remaining -= pick.component.minutes;
    }
  }
  // If a template slot found nothing, fill with any remaining eligible evaluation/close component.
  if (need.cluster && !TEMPLATES[need.cluster]) {
    for (const s of ranked) {
      if (!chosen.includes(s.component.id) && s.component.minutes <= remaining) {
        chosen.push(s.component.id);
        remaining -= s.component.minutes;
      }
    }
  }
  return sortByTeachingOrder(chosen, need);
}

export function sortByTeachingOrder(ids: string[], need?: Need): string[] {
  const template = TEMPLATES[need?.cluster ?? ''];
  const kindIndex = (k: Kind) => {
    const t = template?.indexOf(k) ?? -1;
    return t >= 0 ? t : 100 + KIND_ORDER.indexOf(k);
  };
  return [...ids].sort((a, b) => {
    const ca = COMPONENTS.find((c) => c.id === a)!;
    const cb = COMPONENTS.find((c) => c.id === b)!;
    return kindIndex(ca.kind) - kindIndex(cb.kind) || ca.minutes - cb.minutes || ca.id.localeCompare(cb.id);
  });
}

export interface FamilyGroup {
  familyId: string;
  lead: Resource;
  members: Resource[];
  items: ScoredComponent[];
  bestScore: number;
}

/** Groups ranked components under their version family, authoritative version first. */
export function groupByFamily(scored: ScoredComponent[]): FamilyGroup[] {
  const map = new Map<string, FamilyGroup>();
  for (const s of scored) {
    const fid = s.resource.familyId;
    let g = map.get(fid);
    if (!g) {
      g = { familyId: fid, lead: s.resource, members: [], items: [], bestScore: s.score };
      map.set(fid, g);
    }
    g.items.push(s);
    if (!g.members.includes(s.resource)) g.members.push(s.resource);
    if (s.resource.authority === 'authoritative') g.lead = s.resource;
    g.bestScore = Math.max(g.bestScore, s.score);
  }
  return [...map.values()].sort((a, b) => b.bestScore - a.bestScore);
}
