import { COMPONENTS, RESOURCES, VISUALS, componentsOf } from '../data';
import type { Authority, ClusterId, Format, Resource } from './types';

const SYNONYMS: Record<string, string[]> = {
  ppe: ['protective', 'equipment', 'gloves', 'masks'],
  protective: ['ppe'],
  harassment: ['abuse', 'respect', 'complaint'],
  complaint: ['grievance', 'report', 'concern'],
  grievance: ['complaint'],
  literacy: ['pictures', 'visual', 'icons'],
  visual: ['pictures', 'illustration', 'poster', 'icons'],
  picture: ['visual', 'illustration'],
  pictures: ['visual', 'illustration'],
  safety: ['hazard', 'osh'],
  hazard: ['safety'],
  gender: ['women', 'inclusive', 'equality'],
  women: ['gender'],
  evaluation: ['feedback', 'knowledge check'],
  supervisor: ['supervisors'],
  supervisors: ['supervisor'],
  cambodia: ['cambodian'],
};

const STOP = new Set(['a', 'an', 'and', 'the', 'for', 'of', 'to', 'in', 'on', 'with', 'how', 'what', 'i', 'my', 'about', 'need', 'session']);

export const tokenize = (q: string) =>
  q
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));

export interface LibraryFilters {
  clusters: ClusterId[];
  formats: Format[];
  authority: Authority[];
  visualOnly: boolean;
  genderRelevant: boolean;
  showSuperseded: boolean;
}

export const EMPTY_FILTERS: LibraryFilters = {
  clusters: [],
  formats: [],
  authority: [],
  visualOnly: false,
  genderRelevant: false,
  showSuperseded: false,
};

export interface SearchHit {
  resource: Resource;
  score: number;
  matchedIn: string[];
  matchedComponents: string[];
}

const hasVisual = (r: Resource) => componentsOf(r.id).some((c) => c.visualId);
const isGenderRelevant = (r: Resource) =>
  r.clusters.includes('gender') || componentsOf(r.id).some((c) => c.genderTags?.length);

export function searchResources(query: string, filters: LibraryFilters = EMPTY_FILTERS): SearchHit[] {
  const base = tokenize(query);
  const expanded = new Set(base.flatMap((t) => [t, ...(SYNONYMS[t] ?? [])]));
  const hits: SearchHit[] = [];

  for (const r of RESOURCES) {
    if (!filters.showSuperseded && r.authority === 'superseded' && !filters.authority.includes('superseded')) continue;
    if (filters.clusters.length && !r.clusters.some((c) => filters.clusters.includes(c))) continue;
    if (filters.formats.length && !filters.formats.includes(r.format)) continue;
    if (filters.authority.length && !filters.authority.includes(r.authority)) continue;
    if (filters.visualOnly && !hasVisual(r)) continue;
    if (filters.genderRelevant && !isGenderRelevant(r)) continue;

    if (!expanded.size) {
      hits.push({ resource: r, score: 0, matchedIn: [], matchedComponents: [] });
      continue;
    }

    let score = 0;
    const matchedIn = new Set<string>();
    const matchedComponents = new Set<string>();
    const title = r.title.toLowerCase();
    const meta = [r.summary, r.tags.join(' '), r.packageName, r.country, r.clusters.join(' ')].join(' ').toLowerCase();

    for (const t of expanded) {
      const weight = base.includes(t) ? 1 : 0.5;
      if (title.includes(t)) {
        score += 4 * weight;
        matchedIn.add('title');
      }
      if (meta.includes(t)) {
        score += 2 * weight;
        matchedIn.add('metadata');
      }
      for (const c of componentsOf(r.id)) {
        const text = `${c.title} ${c.text} ${c.tags.join(' ')}`.toLowerCase();
        const visual = c.visualId ? `${VISUALS[c.visualId]?.caption} ${VISUALS[c.visualId]?.alt}`.toLowerCase() : '';
        if (text.includes(t)) {
          score += 1 * weight;
          matchedComponents.add(c.id);
          matchedIn.add('component text');
        }
        if (visual.includes(t)) {
          score += 1.5 * weight;
          matchedComponents.add(c.id);
          matchedIn.add('image description');
        }
      }
    }
    if (score > 0) {
      if (r.authority === 'authoritative') score += 0.5;
      hits.push({ resource: r, score, matchedIn: [...matchedIn], matchedComponents: [...matchedComponents] });
    }
  }
  return hits.sort((a, b) => b.score - a.score || a.resource.title.localeCompare(b.resource.title));
}

export const totalComponents = COMPONENTS.length;
