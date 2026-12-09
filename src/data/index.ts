import type { Component, Need, Page, Resource, Scenario } from '../domain/types';
import { COMPONENTS } from './components';
import { FAMILY_COLORS, RESOURCES } from './resources';

export { COMPONENTS, RESOURCES };

const resourceById = new Map(RESOURCES.map((r) => [r.id, r]));
const componentById = new Map(COMPONENTS.map((c) => [c.id, c]));

export const getResource = (id: string): Resource | undefined => resourceById.get(id);
export const getComponent = (id: string): Component | undefined => componentById.get(id);
export const componentsOf = (resourceId: string) => COMPONENTS.filter((c) => c.resourceId === resourceId);
export const familyColor = (resourceId: string) => FAMILY_COLORS[getResource(resourceId)?.familyId ?? ''] ?? '#64748B';
export const familyMembers = (familyId: string) => RESOURCES.filter((r) => r.familyId === familyId);

/** Source pages: every component sits on its own page, next to any extra pages. */
export function pagesOf(resourceId: string): (Page & { componentId?: string; context?: string })[] {
  const r = getResource(resourceId);
  if (!r) return [];
  const pages: (Page & { componentId?: string; context?: string })[] = [...(r.extraPages ?? [])];
  for (const c of componentsOf(resourceId)) {
    pages.push({
      locator: c.locator,
      heading: c.title,
      paragraphs: [c.text, ...(c.notes ? [`Facilitator note: ${c.notes}`] : [])],
      visualId: c.visualId,
      componentId: c.id,
      context: c.context,
    });
  }
  const num = (l: string) => parseInt(l.replace(/\D+/g, ' ').trim().split(' ')[0] || '999', 10);
  return pages.sort((a, b) => num(a.locator) - num(b.locator));
}

const baseNeed: Need = {
  role: 'advisor',
  purpose: 'training',
  cluster: null,
  audience: null,
  groupSize: 20,
  minutes: 90,
  firstSession: true,
  context: [],
  literacy: 'standard',
  country: '',
  language: 'English',
};

export const EMPTY_NEED = baseNeed;

export const SCENARIOS: Scenario[] = [
  {
    id: 'sokha',
    persona: 'Sokha',
    personaRole: 'Enterprise Advisor · Cambodia',
    title: 'Two-hour harassment-prevention session for line supervisors',
    blurb:
      'A garment factory recently received two harassment complaints. Sokha must run a two-hour session for 25 line supervisors, most of them men.',
    highlight: 'Gender check flags stereotyped case studies and adds confidential complaint handling.',
    need: {
      ...baseNeed,
      scenarioId: 'sokha',
      role: 'advisor',
      cluster: 'harassment',
      audience: 'supervisors',
      groupSize: 25,
      minutes: 120,
      context: ['recent-complaints', 'mostly-men'],
      country: 'Cambodia',
    },
  },
  {
    id: 'farhana',
    persona: 'Farhana',
    personaRole: 'Trainer · Bangladesh',
    title: '90-minute safety workshop for workers with mixed literacy',
    blurb:
      'Farhana needs a practical safety workshop for 20 sewing-floor workers with mixed reading levels. The request never mentions gender.',
    highlight: 'Gender is relevant anyway: PPE fit and equal participation are proposed, with sources.',
    need: {
      ...baseNeed,
      scenarioId: 'farhana',
      role: 'trainer',
      cluster: 'osh',
      audience: 'workers',
      groupSize: 20,
      minutes: 90,
      literacy: 'mixed',
      country: 'Bangladesh',
    },
  },
  {
    id: 'minh',
    persona: 'Minh',
    personaRole: 'Technical Focal Point · Viet Nam',
    title: '45-minute evaluation clinic for country trainers',
    blurb:
      'Minh wants a short clinic on evaluating workshops for the country training team.',
    highlight: 'Honest limits: no gender content is invented where the library has none; the gap is logged.',
    need: {
      ...baseNeed,
      scenarioId: 'minh',
      role: 'focal-point',
      cluster: 'evaluation',
      audience: 'trainers',
      groupSize: 12,
      minutes: 45,
      country: 'Viet Nam',
    },
  },
];

export const getScenario = (id: string | undefined) => SCENARIOS.find((s) => s.id === id);

export const VISUALS: Record<string, { caption: string; alt: string }> = {
  'poster-speakup': {
    caption: 'Poster: "Speak up — we listen"',
    alt: 'A worker talks to a supervisor at a sewing line. Below, four icons show who a worker can talk to: supervisor, HR officer, worker representative and hotline.',
  },
  'roleplay-cards': {
    caption: 'Role-play cards: worker, supervisor, observer',
    alt: 'Three illustrated cards labelled Worker, Supervisor and Observer, each with a short prompt.',
  },
  'case-comic': {
    caption: 'Comic panels for the night-shift case study',
    alt: 'Three comic panels: a mechanic standing too close to a sewing operator, the operator looking uncomfortable, and the operator speaking to a supervisor.',
  },
  'hazard-scene': {
    caption: 'Illustrated factory scene with hidden hazards',
    alt: 'A factory floor with workers at machines, a blocked exit, a loose cable on the floor, unlabelled chemical containers and a worker without ear protection.',
  },
  'referral-icons': {
    caption: 'Referral icons: who can help you',
    alt: 'Four large icons in a row: supervisor, HR officer, worker representative and a phone for the hotline, each with a blank box for a name and number.',
  },
  'workshop-layout': {
    caption: 'Room layout for small-group work',
    alt: 'Top-down view of a training room with four round tables of five chairs and a flipchart at the front.',
  },
};
