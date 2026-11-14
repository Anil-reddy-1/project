interface TimelineProps {
  steps: readonly string[];
  /** Index of the step in progress; steps before it are done. null = unknown status. */
  current: number | null;
  cancelled?: boolean;
}

/** Vertical order-tracking timeline. */
export function Timeline({ steps, current, cancelled = false }: TimelineProps) {
  if (cancelled) {
    return (
      <p role="status" className="rounded-ctl bg-[#F6E1DC] px-3 py-2 text-sm font-medium text-[#8F2F22]">
        This order was cancelled.
      </p>
    );
  }
  if (current === null) {
    return (
      <p role="status" className="rounded-ctl bg-sunk px-3 py-2 text-sm text-ink-2">
        Status unavailable
      </p>
    );
  }
  return (
    <ol className="space-y-0" aria-label="Order progress">
      {steps.map((label, i) => {
        const done = i < current || (i === current && i === steps.length - 1);
        const now = i === current && !done;
        return (
          <li key={label} className="relative flex gap-3 pb-6 last:pb-0" aria-current={now ? 'step' : undefined}>
            {i < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute left-[7px] top-4 bottom-0 w-0.5 ${i < current ? 'bg-forest' : 'bg-line'}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`z-10 mt-0.5 h-4 w-4 shrink-0 rounded-full border-2 ${
                done
                  ? 'border-forest bg-forest'
                  : now
                    ? 'border-gold bg-surface ring-4 ring-gold-tint'
                    : 'border-line bg-surface'
              }`}
            />
            <span className={`text-sm ${now ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-ink-3'}`}>
              {label}
              <span className="sr-only">{done ? ' (done)' : now ? ' (in progress)' : ' (upcoming)'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
