import { ExternalLink, X } from 'lucide-react';

const DAY_BADGE_CLASSES = [
  'bg-indigo text-on-indigo',
  'bg-primary text-on-primary',
  'bg-sky-600 text-white',
  'bg-violet-600 text-white',
  'bg-amber-600 text-white',
];

export default function StopCard({
  stop,
  index,
  dayIndex,
  daysCount,
  onMoveDay,
  onRemove,
}) {
  const badgeClass =
    DAY_BADGE_CLASSES[dayIndex % DAY_BADGE_CLASSES.length] ||
    DAY_BADGE_CLASSES[0];

  const fee = Number(stop.entryFeeInr ?? stop.ticketCostInr ?? 0);
  const costLabel = fee > 0 ? `INR ${fee}` : 'Free';

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}`;

  return (
    <article className="print-card relative z-10 bg-surface border border-border rounded-card p-4 flex items-start justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <span
          className={`w-7 h-7 rounded-full ${badgeClass} font-label text-label-md font-semibold flex items-center justify-center shrink-0 tabular-nums`}
        >
          {index + 1}
        </span>
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-title text-title-sm text-on-surface">
              {stop.name}
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-canvas border border-border text-on-surface-muted font-label text-label-md">
              {stop.category}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            Visit: {Number(stop.visitHours || 1).toFixed(1)} h &nbsp;&bull;&nbsp;{' '}
            {costLabel}
          </p>
        </div>
      </div>

      <div className="no-print flex items-center gap-2 shrink-0">
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-label text-label-md font-medium text-primary hover:text-deep-teal-hover transition-colors duration-120 ease-out"
        >
          <span>Navigate</span>
          <ExternalLink className="w-3 h-3" strokeWidth={1.75} />
        </a>

        {daysCount > 1 && (
          <select
            aria-label={`Move ${stop.name} to another day`}
            value={dayIndex}
            onChange={(e) => onMoveDay(stop.id, dayIndex, Number(e.target.value))}
            className="px-2 py-1 rounded-control bg-canvas border border-border text-on-surface-muted hover:text-on-surface font-label text-label-md transition-colors duration-120 ease-out focus:outline-none focus:border-deep-teal"
          >
            {Array.from({ length: daysCount }, (_, i) => (
              <option key={i} value={i}>
                {i === dayIndex ? 'Move ▾' : `Day ${i + 1}`}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => onRemove(stop.id, dayIndex)}
          aria-label={`Remove ${stop.name}`}
          title="Remove stop"
          className="p-1 rounded-control text-on-surface-muted hover:text-on-surface hover:bg-canvas transition-colors duration-120 ease-out"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>
      </div>
    </article>
  );
}
