import type { ReactNode } from 'react';

export interface ChartPatterns {
  matches: string[];
  pending: string[];
  names?: Record<string, string>;
}

export function localChartTime(datetime: string) {
  return datetime.replace('T', ' ').replace(/(Z|[+-]\d\d:\d\d)$/, '');
}

export function ChartFacts({ entries }: { entries: [string, ReactNode][] }) {
  return <dl className="report-meta" aria-label="命主资料">
    {entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>;
}

export function PatternNames({ patterns }: { patterns: ChartPatterns }) {
  return <div className="chart-pattern-list">
    {patterns.matches.length > 0
      ? <ul>{patterns.matches.map((id) => <li key={id}>{patterns.names?.[id] ?? id}</li>)}</ul>
      : <p>未命中可确认格局。</p>}
    {patterns.pending.length > 0 && <small>另有 {patterns.pending.length} 条规则需要补充资料。</small>}
  </div>;
}
