import { createHash } from 'node:crypto';

/** Уровни SAST-отчёта GitLab в терминах отчёта Code Quality. */
const SEVERITY = {
  Critical: 'blocker',
  High: 'critical',
  Medium: 'major',
  Low: 'minor',
  Info: 'info',
  Unknown: 'info',
};

function toIssue({ name, description = 'без описания', severity, location, identifiers }) {
  const { file: path = 'unknown', start_line: begin = 1 } = location ?? {};
  const rule = identifiers?.[0]?.value ?? 'sast';
  return {
    description: `SAST: ${name ?? description}`,
    check_name: rule,
    fingerprint: createHash('sha256').update(`${rule}:${path}:${begin}`).digest('hex'),
    severity: SEVERITY[severity] ?? 'info',
    location: { path, lines: { begin } },
  };
}

export const toCodeQuality = (report) => (report.vulnerabilities ?? []).map(toIssue);

export const hasCritical = (report) =>
  (report.vulnerabilities ?? []).some((item) => item.severity === 'Critical');
