import type { AudienceId, ClusterId, Kind, Role } from '../domain/types';

export const CLUSTERS: { id: ClusterId; label: string; hint: string }[] = [
  { id: 'harassment', label: 'Harassment & discrimination', hint: 'Sexual harassment, abuse, non-discrimination' },
  { id: 'osh', label: 'Occupational safety & health', hint: 'Hazards, PPE, emergency preparedness' },
  { id: 'communication', label: 'Workplace communication', hint: 'Supervisory skills, feedback, dialogue' },
  { id: 'evaluation', label: 'Training evaluation', hint: 'Feedback, knowledge checks, follow-up' },
  { id: 'tot', label: 'Training of trainers', hint: 'Session design, facilitation' },
  { id: 'wages', label: 'Wages & working time', hint: 'Payslips, overtime, hours' },
  { id: 'foa', label: 'Workplace cooperation', hint: 'Bipartite committees, dialogue' },
  { id: 'maternity', label: 'Maternity protection', hint: 'Pregnancy, breastfeeding, leave' },
  { id: 'gender', label: 'Gender equality', hint: 'Cross-cutting guidance' },
];

export const clusterLabel = (id: string | null | undefined) =>
  CLUSTERS.find((c) => c.id === id)?.label ?? 'Any topic';

export const AUDIENCES: { id: AudienceId; label: string }[] = [
  { id: 'supervisors', label: 'Line supervisors' },
  { id: 'workers', label: 'Workers' },
  { id: 'managers', label: 'Factory managers' },
  { id: 'hr', label: 'HR & compliance staff' },
  { id: 'committee', label: 'Bipartite committee' },
  { id: 'trainers', label: 'Trainers & advisors' },
];

export const audienceLabel = (id: string | null | undefined) =>
  AUDIENCES.find((a) => a.id === id)?.label ?? 'Any audience';

export const CONTEXTS: { id: string; label: string }[] = [
  { id: 'recent-complaints', label: 'Recent complaints or incidents' },
  { id: 'mostly-men', label: 'Group is mostly men' },
  { id: 'mostly-women', label: 'Group is mostly women' },
  { id: 'new-supervisors', label: 'Newly promoted supervisors' },
  { id: 'follow-up', label: 'Follow-up to earlier training' },
  { id: 'shift-workers', label: 'Night or rotating shifts' },
];

export const contextLabel = (id: string) => CONTEXTS.find((c) => c.id === id)?.label ?? id;

export const ROLES: { id: Role; label: string; blurb: string }[] = [
  { id: 'advisor', label: 'Enterprise Advisor', blurb: 'Advisory visits and factory sessions' },
  { id: 'trainer', label: 'Trainer', blurb: 'Workshops for workers and supervisors' },
  { id: 'focal-point', label: 'Technical Focal Point', blurb: 'Curates and adapts global content' },
];

export const roleLabel = (id: Role) => ROLES.find((r) => r.id === id)?.label ?? id;

export const KIND_LABEL: Record<Kind, string> = {
  opening: 'Opening',
  input: 'Input',
  case: 'Case study',
  practice: 'Practice',
  discussion: 'Discussion',
  handout: 'Handout',
  visual: 'Visual aid',
  checklist: 'Checklist',
  evaluation: 'Evaluation',
  close: 'Close',
};

/** Teaching order used when assembling a session. */
export const KIND_ORDER: Kind[] = [
  'opening',
  'input',
  'case',
  'practice',
  'discussion',
  'checklist',
  'handout',
  'visual',
  'evaluation',
  'close',
];
