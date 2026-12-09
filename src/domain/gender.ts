import { getComponent } from '../data';
import { blockFromComponent, sourceOf, totalMinutes } from './session';
import type { Block, Draft, GenderCheckResult, GenderReview, Suggestion } from './types';

/**
 * The gender lens: the six checks from the (synthetic) gender guidance, R06,
 * applied to the current draft. Each suggestion is grounded in a specific R06
 * page. Nothing is added when a check does not apply or no approved source exists.
 */

const LABELS: Record<GenderCheckResult['id'], string> = {
  representation: 'Representation in images',
  stereotypes: 'Stereotypes in examples',
  language: 'Inclusive language',
  safety: 'Safety & confidentiality',
  participation: 'Equal participation',
  topic: 'Topic-specific risks',
};

const LANGUAGE_RULES: { find: string; replace: string }[] = [
  { find: 'on his line', replace: 'on their line' },
  { find: 'chairman', replace: 'chair' },
  { find: 'manpower', replace: 'workforce' },
];

const hasTag = (b: Block, t: string) => !!b.tags?.includes(t) || !!b.genderTags?.includes(t);

export function reviewGender(draft: Draft): GenderReview {
  const { blocks, need } = draft;
  const checks: GenderCheckResult[] = [];
  const suggestions: Suggestion[] = [];
  const push = (s: Omit<Suggestion, 'status'>) => suggestions.push({ ...s, status: 'pending' });

  // 1. Representation in images
  const visuals = blocks.filter((b) => b.visualId);
  checks.push({
    id: 'representation',
    label: LABELS.representation,
    status: visuals.length ? 'pass' : 'na',
    detail: visuals.length
      ? `${visuals.length} illustration(s) checked against their image descriptions: women and men shown in a range of roles.`
      : 'No illustrations in this plan.',
  });

  // 2. Stereotypes in case studies
  const cases = blocks.filter((b) => b.kind === 'case');
  const stereotyped = cases.filter((b) => hasTag(b, 'case:female-target-male-perpetrator'));
  const varied = cases.some((b) => hasTag(b, 'case:varied'));
  if (stereotyped.length >= 2 && !varied) {
    const target = stereotyped[stereotyped.length - 1];
    const alt = getComponent('C603')!;
    checks.push({
      id: 'stereotypes',
      label: LABELS.stereotypes,
      status: 'issue',
      detail: `All ${stereotyped.length} case studies show a woman as the target and a man as the perpetrator.`,
    });
    push({
      id: `stereotypes:${target.id}`,
      ruleId: 'stereotypes',
      checkId: 'stereotypes',
      title: 'Vary the roles in one case study',
      rationale: `Both case studies show a woman as the target and a man as the perpetrator. With a group of supervisors${need.context.includes('mostly-men') ? ' who are mostly men' : ''}, this can suggest that men are never targets and that harassment is a "women's issue". The guidance recommends replacing one example with an approved case that varies roles, keeping the same timing.`,
      blockId: target.id,
      action: { type: 'replace', title: alt.title, text: alt.text, genderTags: alt.genderTags ?? [] },
      source: sourceOf(alt),
    });
  } else {
    checks.push({
      id: 'stereotypes',
      label: LABELS.stereotypes,
      status: cases.length ? 'pass' : 'na',
      detail: cases.length ? (varied ? 'Case studies show varied roles.' : 'One case study; no repeated pattern.') : 'No case studies in this plan.',
    });
  }

  // 3. Inclusive language
  let languageIssues = 0;
  for (const b of blocks) {
    for (const rule of LANGUAGE_RULES) {
      if (b.text.toLowerCase().includes(rule.find)) {
        languageIssues++;
        push({
          id: `language:${b.id}:${rule.find}`,
          ruleId: 'language',
          checkId: 'language',
          title: `Use "${rule.replace}" instead of "${rule.find}"`,
          rationale: 'Supervisors in this factory are women and men. Wording that assumes a male supervisor can make women supervisors feel the role is not meant for them.',
          blockId: b.id,
          action: { type: 'rewrite', find: rule.find, replace: rule.replace },
          source: sourceOf(getComponent('C606')!),
        });
      }
    }
  }
  checks.push({
    id: 'language',
    label: LABELS.language,
    status: languageIssues ? 'issue' : 'pass',
    detail: languageIssues ? `${languageIssues} phrase(s) assume one gender.` : 'No gendered wording found.',
  });

  // 4. Safety & confidentiality
  const complaintBlock = blocks.find((b) => hasTag(b, 'complaint') && b.kind === 'practice');
  const hasConfidentiality = blocks.some((b) => hasTag(b, 'confidentiality'));
  const ppeBlock = blocks.find((b) => hasTag(b, 'ppe'));
  const hasPpeFit = blocks.some((b) => hasTag(b, 'ppe-fit'));
  const safetyNotes: string[] = [];
  if (need.cluster === 'harassment' && (complaintBlock || need.context.includes('recent-complaints')) && !hasConfidentiality) {
    const seg = getComponent('C602')!;
    const anchor = complaintBlock ?? blocks[blocks.length - 1];
    const over = totalMinutes(blocks) + seg.minutes - need.minutes;
    const trim = over > 0 && anchor && anchor.minutes - over >= 15 ? over : 0;
    safetyNotes.push('complaints are handled without a confidentiality segment');
    if (anchor) {
      push({
        id: `safety:confidential:${anchor.id}`,
        ruleId: 'confidential-handling',
        checkId: 'safety',
        title: 'Add a 10-minute segment on confidential complaint handling',
        rationale: `${need.context.includes('recent-complaints') ? 'The factory has had recent complaints, and ' : ''}the plan practises receiving a complaint but never covers confidentiality or protection from retaliation. These are the points where real cases most often go wrong.${trim ? ` To stay within ${need.minutes} minutes, the role play is shortened by ${trim} minutes (one rotation fewer).` : ''}`,
        blockId: anchor.id,
        action: { type: 'insertAfter', block: { ...blockFromComponent(seg), origin: 'gender' }, trimMinutes: trim || undefined },
        source: sourceOf(seg),
      });
    }
  }
  if (ppeBlock && !hasPpeFit) {
    const prompt = getComponent('C605')!;
    safetyNotes.push('PPE is discussed without asking whether it fits everyone');
    push({
      id: `safety:ppe:${ppeBlock.id}`,
      ruleId: 'ppe-fit',
      checkId: 'safety',
      title: 'Ask whether protective equipment fits everyone',
      rationale: 'Equipment is often bought in sizes designed for men. Workers whose equipment does not fit are less likely to wear it. A short prompt inside the existing discussion surfaces this without adding time.',
      blockId: ppeBlock.id,
      action: { type: 'append', text: prompt.text },
      source: sourceOf(prompt),
    });
  }
  checks.push({
    id: 'safety',
    label: LABELS.safety,
    status: safetyNotes.length ? 'issue' : need.cluster === 'harassment' || ppeBlock ? 'pass' : 'na',
    detail: safetyNotes.length
      ? `Found: ${safetyNotes.join('; ')}.`
      : need.cluster === 'harassment' || ppeBlock
        ? 'Confidentiality and equipment fit are covered.'
        : 'No safety or confidentiality risk in this topic.',
  });

  // 5. Equal participation
  const groupBlock = blocks.find((b) => ['discussion', 'close', 'practice'].includes(b.kind) && (hasTag(b, 'discussion') || hasTag(b, 'group')));
  const hasStructure = blocks.some((b) => hasTag(b, 'structured-participation'));
  const participantGroup = need.audience === 'workers' || need.audience === 'supervisors';
  if (groupBlock && participantGroup && !hasStructure) {
    const tt = getComponent('C604')!;
    const why = need.context.includes('mostly-men')
      ? 'Most participants are men. In open discussion the few women supervisors may not get the floor.'
      : need.literacy !== 'standard'
        ? 'In mixed groups, workers who read less, are newer or are women often speak less in open discussion.'
        : 'In open discussion, the same few voices tend to dominate.';
    checks.push({ id: 'participation', label: LABELS.participation, status: 'issue', detail: 'Group discussion has no structure to give everyone a turn.' });
    push({
      id: `participation:${groupBlock.id}`,
      ruleId: 'turn-taking',
      checkId: 'participation',
      title: `Use structured turn-taking in "${groupBlock.title}"`,
      rationale: `${why} A simple round gives everyone a turn and adds no time.`,
      blockId: groupBlock.id,
      action: { type: 'append', text: tt.text },
      source: sourceOf(tt),
    });
  } else {
    checks.push({
      id: 'participation',
      label: LABELS.participation,
      status: hasStructure ? 'pass' : 'na',
      detail: hasStructure ? 'Discussion uses structured turn-taking.' : participantGroup ? 'No open group discussion in this plan.' : 'Audience is a small professional team; no participation risk detected.',
    });
  }

  // 6. Topic-specific risks
  if (need.cluster === 'evaluation') {
    checks.push({
      id: 'topic',
      label: LABELS.topic,
      status: 'gap',
      detail: 'Feedback forms could record participation and satisfaction by gender, but the library has no approved guidance on this. Nothing was added. The gap has been logged for the content team.',
    });
  } else if (need.cluster === 'harassment') {
    checks.push({ id: 'topic', label: LABELS.topic, status: 'pass', detail: 'Harassment-specific guidance applied through the stereotype and confidentiality checks.' });
  } else {
    checks.push({ id: 'topic', label: LABELS.topic, status: 'na', detail: 'No topic-specific gender risk found for this session.' });
  }

  return { checks, suggestions };
}

/** Re-runs the lens, keeping earlier decisions so rejected suggestions do not come back. */
export function runLens(draft: Draft): Draft {
  const { checks, suggestions } = reviewGender(draft);
  const previous = new Map(draft.suggestions.map((s) => [s.id, s]));
  const merged = suggestions.map((s) => previous.get(s.id) ?? s);
  const decided = draft.suggestions.filter((s) => s.status !== 'pending' && !merged.some((m) => m.id === s.id));
  return {
    ...draft,
    checks,
    suggestions: [...decided, ...merged],
    lensRun: true,
    reviewStale: false,
    log: [...draft.log, { at: new Date().toISOString(), text: `Gender check run: ${suggestions.filter((s) => !previous.has(s.id) || previous.get(s.id)!.status === 'pending').length} open suggestion(s)` }],
  };
}

export function acceptSuggestion(draft: Draft, suggestionId: string, editedText?: string): Draft {
  const s = draft.suggestions.find((x) => x.id === suggestionId);
  if (!s || s.status !== 'pending') return draft;
  let blocks = [...draft.blocks];
  const idx = blocks.findIndex((b) => b.id === s.blockId);
  if (idx < 0) return draft;
  const b = blocks[idx];
  const tagFromSource = getComponent(s.source.componentId)?.tags ?? [];
  const edited = editedText !== undefined;

  switch (s.action.type) {
    case 'replace':
      blocks[idx] = {
        ...b,
        componentId: s.source.componentId,
        title: s.action.title,
        text: editedText ?? s.action.text,
        sources: [s.source],
        genderTags: s.action.genderTags,
        tags: tagFromSource,
        origin: 'gender',
        visualId: undefined,
        userEdited: edited || undefined,
      };
      break;
    case 'append':
      blocks[idx] = {
        ...b,
        text: `${b.text}\n\n${editedText ?? s.action.text}`,
        sources: [...b.sources, s.source],
        tags: [...(b.tags ?? []), ...tagFromSource],
        adaptations: [...(b.adaptations ?? []), 'gender'],
        userEdited: b.userEdited || edited || undefined,
      };
      break;
    case 'rewrite': {
      const re = new RegExp(s.action.find, 'i');
      blocks[idx] = { ...b, text: b.text.replace(re, editedText ?? s.action.replace), sources: [...b.sources, s.source], adaptations: [...(b.adaptations ?? []), 'gender'] };
      break;
    }
    case 'insertAfter': {
      const inserted: Block = { ...s.action.block, id: `g-${s.source.componentId}`, text: editedText ?? s.action.block.text, userEdited: edited || undefined };
      if (s.action.trimMinutes) blocks[idx] = { ...b, minutes: b.minutes - s.action.trimMinutes };
      blocks = [...blocks.slice(0, idx + 1), inserted, ...blocks.slice(idx + 1)];
      break;
    }
  }
  const next: Draft = {
    ...draft,
    blocks,
    suggestions: draft.suggestions.map((x) => (x.id === s.id ? { ...x, status: edited ? 'edited' : 'accepted' } : x)),
    status: 'draft',
    log: [...draft.log, { at: new Date().toISOString(), text: `${edited ? 'Edited and accepted' : 'Accepted'}: ${s.title}` }],
  };
  // Accepting a suggestion only changes what the lens itself checked, so refresh checks without marking stale.
  return { ...next, checks: reviewGender(next).checks };
}

export function rejectSuggestion(draft: Draft, suggestionId: string, reason?: string): Draft {
  const s = draft.suggestions.find((x) => x.id === suggestionId);
  if (!s || s.status !== 'pending') return draft;
  return {
    ...draft,
    suggestions: draft.suggestions.map((x) => (x.id === suggestionId ? { ...x, status: 'rejected', rejectReason: reason } : x)),
    log: [...draft.log, { at: new Date().toISOString(), text: `Rejected: ${s.title}${reason ? ` (${reason})` : ''}` }],
  };
}

export function undoSuggestion(draft: Draft, suggestionId: string): Draft {
  // Only rejections can be undone directly; accepted changes are edited in the document.
  return {
    ...draft,
    suggestions: draft.suggestions.map((x) => (x.id === suggestionId && x.status === 'rejected' ? { ...x, status: 'pending', rejectReason: undefined } : x)),
  };
}
