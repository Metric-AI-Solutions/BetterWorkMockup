export type Role = 'advisor' | 'trainer' | 'focal-point';
export type Authority = 'authoritative' | 'adaptation' | 'superseded' | 'unreviewed';
export type Format = 'pdf' | 'docx' | 'pptx' | 'xlsx';
export type Kind =
  | 'opening'
  | 'input'
  | 'case'
  | 'practice'
  | 'discussion'
  | 'handout'
  | 'visual'
  | 'checklist'
  | 'evaluation'
  | 'close';

export type ClusterId =
  | 'harassment'
  | 'osh'
  | 'communication'
  | 'evaluation'
  | 'gender'
  | 'tot'
  | 'wages'
  | 'foa'
  | 'maternity';

export type AudienceId = 'supervisors' | 'workers' | 'managers' | 'trainers' | 'hr' | 'committee';

export interface Resource {
  id: string;
  title: string;
  packageName: string;
  format: Format;
  authority: Authority;
  familyId: string;
  parentId?: string;
  version: string;
  country: string;
  reviewedAt: string;
  owner: string;
  summary: string;
  clusters: ClusterId[];
  audiences: AudienceId[];
  tags: string[];
  /** Ids of resources that look like overlaps or duplicates, unconfirmed by a curator. */
  overlapIds?: { id: string; reason: string }[];
  /** Pages or slides not tied to a component, e.g. covers and contents. */
  extraPages?: Page[];
}

export interface Page {
  locator: string;
  heading: string;
  paragraphs: string[];
  visualId?: string;
}

export interface Component {
  id: string;
  resourceId: string;
  title: string;
  kind: Kind;
  minutes: number;
  /** Shortest sensible duration; used by "shorten" adaptations. */
  minMinutes?: number;
  locator: string;
  /** Text before the component on the source page, shown for context. */
  context?: string;
  text: string;
  notes?: string;
  objectives?: string[];
  clusters: ClusterId[];
  audiences: AudienceId[];
  tags: string[];
  /** Tags used by the gender lens: representation flags, topic markers. */
  genderTags?: string[];
  visualId?: string;
  level?: 'intro' | 'advanced';
  /** Hand-authored alternatives keyed by adaptation id. */
  alternates?: Partial<Record<AdaptationId, { text: string; minutes?: number; visualId?: string; note: string }>>;
}

export type AdaptationId = 'simplify' | 'shorten' | 'visual';

export interface Need {
  scenarioId?: string;
  role: Role;
  purpose: 'training' | 'advisory';
  cluster: ClusterId | null;
  audience: AudienceId | null;
  groupSize: number;
  minutes: number;
  firstSession: boolean;
  context: string[];
  literacy: 'standard' | 'mixed' | 'low';
  country: string;
  language: string;
  notes?: string;
}

export interface SourceRef {
  resourceId: string;
  componentId: string;
  locator: string;
}

export type BlockOrigin = 'source' | 'adapted' | 'gender' | 'user';

export interface Block {
  id: string;
  componentId?: string;
  title: string;
  kind: Kind;
  minutes: number;
  text: string;
  notes?: string;
  sources: SourceRef[];
  visualId?: string;
  origin: BlockOrigin;
  userEdited?: boolean;
  adaptations?: string[];
  genderTags?: string[];
  tags?: string[];
}

export type SuggestionStatus = 'pending' | 'accepted' | 'rejected' | 'edited';

export interface Suggestion {
  id: string;
  ruleId: string;
  checkId: GenderCheckId;
  title: string;
  rationale: string;
  blockId: string;
  action:
    | { type: 'replace'; title: string; text: string; genderTags: string[] }
    | { type: 'append'; text: string }
    | { type: 'insertAfter'; block: Omit<Block, 'id'>; trimMinutes?: number }
    | { type: 'rewrite'; find: string; replace: string };
  source: SourceRef;
  status: SuggestionStatus;
  rejectReason?: string;
}

export type GenderCheckId =
  | 'representation'
  | 'stereotypes'
  | 'language'
  | 'safety'
  | 'participation'
  | 'topic';

export interface GenderCheckResult {
  id: GenderCheckId;
  label: string;
  status: 'issue' | 'pass' | 'na' | 'gap';
  detail: string;
}

export interface GenderReview {
  checks: GenderCheckResult[];
  suggestions: Suggestion[];
}

export type DraftStatus = 'draft' | 'reviewed' | 'exported';

export interface Draft {
  id: string;
  title: string;
  need: Need;
  objectives: string[];
  blocks: Block[];
  suggestions: Suggestion[];
  checks: GenderCheckResult[];
  lensRun: boolean;
  reviewStale: boolean;
  status: DraftStatus;
  humanConfirmed: boolean;
  log: { at: string; text: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Scenario {
  id: string;
  persona: string;
  personaRole: string;
  title: string;
  blurb: string;
  need: Need;
  highlight: string;
}
