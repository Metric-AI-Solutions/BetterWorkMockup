import { describe, expect, it } from 'vitest';
import { SCENARIOS, getScenario } from '../data';
import { acceptSuggestion, rejectSuggestion, runLens } from '../domain/gender';
import { funnel, recommendedSet } from '../domain/recommend';
import { searchResources, EMPTY_FILTERS } from '../domain/search';
import { applyAdaptation, assemble, previewAdaptation, qualityChecks, totalMinutes } from '../domain/session';

const build = (id: string) => {
  const need = getScenario(id)!.need;
  return assemble(need, recommendedSet(need), `t-${id}`, '2026-12-09T00:00:00Z');
};

describe('recommendations', () => {
  it("builds Sokha's 120-minute session from at least three resources", () => {
    const d = build('sokha');
    expect(totalMinutes(d.blocks)).toBe(120);
    expect(new Set(d.blocks.map((b) => b.sources[0].resourceId)).size).toBeGreaterThanOrEqual(3);
    expect(d.blocks.some((b) => b.sources[0].resourceId === 'R03')).toBe(false);
  });

  it("builds Farhana's 90-minute workshop", () => {
    const d = build('farhana');
    expect(totalMinutes(d.blocks)).toBe(90);
  });

  it('funnel narrows as answers are given', () => {
    const counts = funnel(SCENARIOS[0].need).map((s) => s.count);
    for (let i = 1; i < counts.length; i++) expect(counts[i]).toBeLessThanOrEqual(counts[i - 1]);
    expect(counts[counts.length - 1]).toBeGreaterThan(0);
  });

  it('reports an empty funnel for a topic the library does not cover', () => {
    const f = funnel({ ...SCENARIOS[0].need, cluster: 'maternity' });
    expect(f[1].count).toBe(0);
  });
});

describe('gender lens', () => {
  it('finds stereotype, confidentiality, participation and language issues for Sokha', () => {
    const d = runLens(build('sokha'));
    const rules = d.suggestions.map((s) => s.ruleId).sort();
    expect(rules).toEqual(['confidential-handling', 'language', 'stereotypes', 'turn-taking']);
  });

  it('proposes PPE fit and turn-taking for Farhana without being asked', () => {
    const d = runLens(build('farhana'));
    expect(d.suggestions.map((s) => s.ruleId).sort()).toEqual(['ppe-fit', 'turn-taking']);
  });

  it('invents nothing for Minh and reports the gap', () => {
    const d = runLens(build('minh'));
    expect(d.suggestions).toHaveLength(0);
    expect(d.checks.find((c) => c.id === 'topic')?.status).toBe('gap');
  });

  it('accepting the confidentiality segment keeps the session at 120 minutes', () => {
    let d = runLens(build('sokha'));
    const s = d.suggestions.find((x) => x.ruleId === 'confidential-handling')!;
    d = acceptSuggestion(d, s.id);
    expect(totalMinutes(d.blocks)).toBe(120);
    expect(d.blocks.some((b) => b.sources.some((src) => src.componentId === 'C602'))).toBe(true);
  });

  it('rejected suggestions do not come back on re-run', () => {
    let d = runLens(build('sokha'));
    const s = d.suggestions.find((x) => x.ruleId === 'stereotypes')!;
    d = rejectSuggestion(d, s.id, 'Not relevant');
    d = runLens(d);
    expect(d.suggestions.filter((x) => x.id === s.id)).toHaveLength(1);
    expect(d.suggestions.find((x) => x.id === s.id)!.status).toBe('rejected');
  });
});

describe('adaptations and checks', () => {
  it('shortens Sokha to 90 minutes using approved shorter versions', () => {
    const d = build('sokha');
    const p = previewAdaptation(d, 'shorten');
    const next = applyAdaptation(d, p);
    expect(totalMinutes(next.blocks)).toBe(90);
    expect(next.need.minutes).toBe(90);
  });

  it('says so when no simplified version exists', () => {
    const p = previewAdaptation(build('minh'), 'simplify');
    expect(p.changes).toHaveLength(0);
    expect(p.unsupported).toBeTruthy();
  });

  it('flags a duration mismatch', () => {
    const c = qualityChecks(build('minh')).find((x) => x.id === 'duration')!;
    expect(c.status).toBe('warn');
  });
});

describe('search', () => {
  it('finds visual content through image descriptions', () => {
    const hits = searchResources('blocked exit', EMPTY_FILTERS);
    expect(hits[0].resource.id).toBe('R09');
    expect(hits[0].matchedIn).toContain('image description');
  });

  it('expands synonyms and hides superseded versions by default', () => {
    const hits = searchResources('protective equipment', EMPTY_FILTERS).map((h) => h.resource.id);
    expect(hits).toContain('R07');
    expect(searchResources('harassment', EMPTY_FILTERS).map((h) => h.resource.id)).not.toContain('R03');
  });
});
