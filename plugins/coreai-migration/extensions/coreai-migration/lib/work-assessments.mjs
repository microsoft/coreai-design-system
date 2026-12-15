// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

export const WORK_TYPES = [
  'import-migration',
  'override-review',
  'visual-verification',
  'environment-blocker',
];
export const ATTENTION_LEVELS = ['required', 'intentional-no-change', 'blocked', 'unknown'];
export const COMPLEXITY_LEVELS = ['low', 'medium', 'high', 'unknown'];
const MAX_CANDIDATES = 40;
const MAX_EVIDENCE = 8;

function workTypes(component) {
  return [
    ...(component.legacyInstances ? ['import-migration'] : []),
    ...(component.flags.length ? ['override-review'] : []),
    ...(component.awaitingVerification ? ['visual-verification'] : []),
    ...(component.blocked ? ['environment-blocker'] : []),
  ];
}

function componentEvidence(component) {
  const locations = [
    ...component.locations.map(({ path, line, state, label }) => ({ path, line, state, label })),
    ...component.flags.map(({ path, line, label }) => ({ path, line, state: 'override', label })),
  ];
  return [
    ...new Map(
      locations.map((location) => [`${location.path}:${location.line}`, location]),
    ).values(),
  ].slice(0, MAX_EVIDENCE);
}

export function workAssessmentContext(report, scan) {
  if (!scan || report.freshness.code.stale) {
    throw new Error('Refresh the dashboard before assessing work.');
  }
  const active = report.queue.filter((item) => !item.pass?.active);
  const candidates = active
    .map((item) => {
      const component = report.components.find((candidate) => candidate.name === item.name);
      if (!component) return undefined;
      return {
        component: component.name,
        status: component.statusLabel,
        workTypes: workTypes(component),
        legacyInstances: component.legacyInstances,
        coreaiInstances: component.coreaiInstances,
        files: component.files,
        blockers: component.blockedBy.map((blocker) => blocker.reason),
        locations: componentEvidence(component),
      };
    })
    .filter((item) => item?.locations.length)
    .slice(0, MAX_CANDIDATES);
  return {
    commit: scan.commit,
    instructions:
      'Assess the effort and whether action is needed for each component from its cited code and deterministic scan facts. Complexity is low, medium, high, or unknown. Attention is required, intentional-no-change, blocked, or unknown. Use intentional-no-change only when code evidence supports leaving the implementation unchanged; it is a proposal for a person to confirm, not an approval. Use blocked only for a concrete blocker supported by evidence. Use unknown whenever the cited source is insufficient. Cite exact scanned source lines and do not infer runtime impact or exhaustiveness.',
    candidates,
    remaining: Math.max(0, active.length - candidates.length),
  };
}

export function prepareWorkAssessments(input, { scan, report, existing, now = new Date() }) {
  if (!scan || scan.commit !== input?.commit) {
    throw new Error('The scanned commit changed. Refresh and rerun the work assessment.');
  }
  const components = new Map(report.components.map((component) => [component.name, component]));
  const candidates = new Set(
    workAssessmentContext(report, scan).candidates.map((candidate) => candidate.component),
  );
  const files = new Map(scan.files.map((file) => [file.path, file]));
  const assessments = new Map(existing.map((item) => [item.component, item]));
  const saved = [];
  const rejected = [];
  const seen = new Set();

  for (const item of (Array.isArray(input.items) ? input.items : []).slice(0, MAX_CANDIDATES)) {
    try {
      const component = String(item?.component ?? '');
      if (!candidates.has(component))
        throw new Error(`"${component}" is not in the current work queue.`);
      if (seen.has(component)) throw new Error(`"${component}" is duplicated in the assessment.`);
      seen.add(component);
      if (!ATTENTION_LEVELS.includes(item.attention)) {
        throw new Error(`attention must be one of ${ATTENTION_LEVELS.join(', ')}.`);
      }
      if (!COMPLEXITY_LEVELS.includes(item.complexity)) {
        throw new Error(`complexity must be one of ${COMPLEXITY_LEVELS.join(', ')}.`);
      }
      if (typeof item.rationale !== 'string' || !item.rationale.trim()) {
        throw new Error('A rationale is required.');
      }
      if (!Array.isArray(item.evidence) || !item.evidence.length) {
        throw new Error('Each assessment needs at least one evidence location.');
      }
      const evidence = item.evidence.slice(0, MAX_EVIDENCE).map((location) => {
        const file = files.get(location?.path);
        const finding = scan.findings[location?.path];
        if (!file || !finding) {
          throw new Error(`Evidence path "${location?.path}" is not in the scanned commit.`);
        }
        if (
          !Number.isInteger(location.line) ||
          location.line < 1 ||
          location.line > finding.lineCount
        ) {
          throw new Error(`Evidence line ${location.line} is outside ${location.path}.`);
        }
        const belongs = componentEvidence(components.get(component)).some(
          (candidate) => candidate.path === location.path && candidate.line === location.line,
        );
        if (!belongs)
          throw new Error(
            `Evidence ${location.path}:${location.line} is not a ${component} work location.`,
          );
        return { path: location.path, line: location.line, blob: file.blob };
      });
      const assessment = {
        component,
        attention: item.attention,
        complexity: item.complexity,
        workTypes: workTypes(components.get(component)),
        rationale: item.rationale.trim().slice(0, 1000),
        confidence: ['high', 'medium', 'low'].includes(item.confidence)
          ? item.confidence
          : 'unknown',
        evidence,
        commit: scan.commit,
        model: typeof input.model === 'string' ? input.model : undefined,
        createdAt: now.toISOString(),
      };
      assessments.set(component, assessment);
      saved.push(component);
    } catch (error) {
      rejected.push({ item, reason: error.message });
    }
  }
  return { assessments: [...assessments.values()], saved, rejected };
}
