import type { ReactNode } from 'react';

export interface SummaryRow {
  label: string;
  value: ReactNode;
  mono?: boolean;
}

/** The "Your application" side tile shared by every step. */
export function ApplicationSummary({
  title = 'Your application',
  rows,
  children,
}: {
  title?: string;
  rows: SummaryRow[];
  children?: ReactNode;
}) {
  return (
    <aside className="r2r-tile" aria-labelledby="summary-title">
      <h2 id="summary-title" className="r2r-heading-03">
        {title}
      </h2>
      <dl className="r2r-summary">
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd className={row.mono ? 'r2r-id-value' : undefined}>{row.value}</dd>
          </div>
        ))}
      </dl>
      {children}
    </aside>
  );
}
