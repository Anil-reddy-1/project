import type { ReactNode } from 'react';

interface StatTileProps {
  label: string;
  value: string;
  delta?: string;
  tone?: 'up' | 'down' | 'warn' | 'neutral';
  hint?: string;
  icon?: ReactNode;
  onClick?: () => void;
  children?: ReactNode;
}

const TONE: Record<NonNullable<StatTileProps['tone']>, string> = {
  up: 'text-ok',
  down: 'text-bad',
  warn: 'text-low',
  neutral: 'text-ink-2',
};

/** KPI tile: label, mono value, optional delta/hint. Clickable when onClick is given. */
export function StatTile({ label, value, delta, tone = 'neutral', hint, icon, onClick, children }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-2 line-clamp-1" title={label}>
          {label}
        </span>
        {icon && <span className="shrink-0 text-ink-3">{icon}</span>}
      </div>
      <div className="mt-1 break-words font-mono text-[22px] font-medium leading-tight tabular-nums text-ink">{value}</div>
      {hint && <p className="mt-0.5 text-xs text-ink-2 line-clamp-1">{hint}</p>}
      {delta && <p className={`mt-1 text-xs font-semibold ${TONE[tone]}`}>{delta}</p>}
      {children && <div className="mt-2 border-t border-line pt-2">{children}</div>}
    </>
  );
  const cls = 'block w-full rounded-card border border-line bg-surface p-4 text-left';
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-shadow hover:shadow-soft`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}
