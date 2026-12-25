import {
  Check,
  Info,
  MapPin,
  Printer,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import StopCard from './StopCard';

function ItinerarySkeleton() {
  return (
    <div
      className="flex flex-col gap-3 animate-pulse"
      aria-label="Generating itinerary"
    >
      <div className="h-12 bg-surface border border-border rounded-card" />
      <div className="h-14 bg-surface border border-border rounded-card" />
      <div className="h-10 bg-surface border border-border rounded-control w-52" />
      <div className="h-20 bg-surface border border-border rounded-card" />
      <div className="h-20 bg-surface border border-border rounded-card" />
      <div className="h-20 bg-surface border border-border rounded-card" />
    </div>
  );
}

export default function ItineraryView() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const {
    activeTrip,
    activeDayIndex,
    setActiveDayIndex,
    isGenerating,
    isReoptimizing,
    plannerError,
    generateTrip,
    editSetup,
    reoptimizeActiveDay,
    moveStopToDay,
    removeStopFromDay,
    persistActiveTrip,
    isSaving,
    saveSuccessMessage,
    dismissedAlertIds,
    dismissAlert,
  } = useTrip();

  if (isGenerating) {
    return <ItinerarySkeleton />;
  }

  if (!activeTrip) {
    return (
      <div className="bg-surface border border-border rounded-card p-6 text-center flex flex-col items-center gap-3">
        <p className="font-body text-body-sm text-on-surface-muted">
          No active itinerary loaded yet.
        </p>
        <button
          type="button"
          onClick={editSetup}
          className="px-4 py-2 rounded-control bg-primary text-on-primary font-label text-label-lg"
        >
          Configure Trip
        </button>
      </div>
    );
  }

  const days = activeTrip.days || [];
  const currentDay = days[activeDayIndex] || days[0];
  const currentStops = currentDay?.stops || [];
  const currentStats = currentDay?.stats || {};
  const summary = activeTrip.summary || {};
  const request = activeTrip.request || {};

  const visibleAlerts = (activeTrip.transparencyAlerts || []).filter(
    (alert) => !(dismissedAlertIds || []).includes(alert.id)
  );

  const firstShort = (days[0]?.weekday || '').slice(0, 3);
  const lastShort = (days[days.length - 1]?.weekday || '').slice(0, 3);
  const weekdayRange =
    days.length > 1 && firstShort && lastShort
      ? `${firstShort}–${lastShort}`
      : firstShort;

  const tripDaysCount = request.tripDays || days.length;
  const dailyCapHours = Number(
    request.dailyTimeCapHours || currentStats.dailyTimeCapHours || 9
  );
  const totalFeeInr = Number(summary.totalEntryFeeInr || 0);
  const totalStops = Number(summary.totalStops || 0);
  const totalDistanceKm = Number(summary.totalDistanceKm || 0);

  const rawBudget = request.totalTripBudgetInr ?? summary.totalTripBudgetInr;
  const hasBudgetLimit =
    rawBudget !== null && rawBudget !== undefined && rawBudget !== '';
  const budgetCap = hasBudgetLimit ? Number(rawBudget) : 0;
  const budgetPct =
    budgetCap > 0
      ? Math.min(100, Math.round((totalFeeInr / budgetCap) * 100))
      : 0;
  const isOverBudget = hasBudgetLimit && totalFeeInr > budgetCap;

  const timeUsedHours = Number(currentStats.totalTimeHours || 0);
  const dailyTimePct =
    dailyCapHours > 0
      ? Math.min(100, Math.round((timeUsedHours / dailyCapHours) * 100))
      : 0;
  const isOverTime = timeUsedHours > dailyCapHours;

  const handleSaveClick = async () => {
    if (!isAuthenticated) {
      openAuthModal({
        cityName: activeTrip.cityName,
        onSuccess: async () => {
          await persistActiveTrip();
        },
      });
      return;
    }
    await persistActiveTrip();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Error Banner */}
      {plannerError && (
        <div
          role="alert"
          className="no-print bg-amber-bg border border-amber-border text-amber-text rounded-control px-3 py-2 flex items-center justify-between gap-2"
        >
          <span className="font-body text-body-sm">{plannerError}</span>
          <button
            type="button"
            onClick={generateTrip}
            className="font-label text-label-md underline shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Print-only Header */}
      <div className="hidden print-only mb-4 border-b border-border pb-3">
        <h1 className="font-headline text-headline-lg text-on-surface">
          RouteCraft Itinerary — {activeTrip.cityName}
        </h1>
        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
          {tripDaysCount} {tripDaysCount === 1 ? 'Day' : 'Days'} (
          {weekdayRange}) &bull; {totalStops} Stops &bull; {totalDistanceKm} km
          &bull; INR {totalFeeInr}
        </p>
      </div>

      {/* a) Collapsed Search Summary Bar */}
      <div className="no-print bg-surface border border-border rounded-card px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin
            className="w-4 h-4 text-deep-teal shrink-0"
            strokeWidth={1.75}
          />
          <p className="font-body text-body-sm text-on-surface tabular-nums truncate">
            {activeTrip.cityName} &bull; {tripDaysCount}{' '}
            {tripDaysCount === 1 ? 'Day' : 'Days'}
            {weekdayRange ? ` (${weekdayRange})` : ''} &bull; {dailyCapHours}{' '}
            h/day &bull;{' '}
            {hasBudgetLimit
              ? `INR ${budgetCap.toLocaleString('en-IN')} budget`
              : 'No budget limit'}
          </p>
        </div>
        <button
          type="button"
          onClick={editSetup}
          className="shrink-0 font-label text-label-md text-primary hover:text-deep-teal-hover transition-colors duration-120 ease-out"
        >
          Edit
        </button>
      </div>

      {/* b) Trip Summary Strip + Single Trip Budget Progress Bar */}
      <div className="no-print bg-surface border border-border rounded-card px-3 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-label text-label-lg text-on-surface tabular-nums">
            {totalStops} {totalStops === 1 ? 'Stop' : 'Stops'}
          </span>
          <span className="text-outline" aria-hidden="true">
            |
          </span>
          <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
            {totalDistanceKm} km total
          </span>
          <span className="text-outline" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className={`font-label text-label-md tabular-nums ${
                isOverBudget ? 'text-amber-text font-semibold' : 'text-on-surface'
              }`}
            >
              {hasBudgetLimit
                ? `INR ${totalFeeInr.toLocaleString(
                    'en-IN'
                  )} / INR ${budgetCap.toLocaleString('en-IN')}`
                : `INR ${totalFeeInr.toLocaleString('en-IN')}`}
            </span>
            {hasBudgetLimit && (
              <div
                className="w-14 h-1.5 bg-surface-subtle rounded-full overflow-hidden border border-border"
                role="progressbar"
                aria-valuenow={budgetPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Trip budget used"
              >
                <div
                  className={`h-full rounded-full transition-all duration-120 ${
                    isOverBudget ? 'bg-amber-600' : 'bg-deep-teal'
                  }`}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-control bg-primary hover:bg-deep-teal-hover disabled:opacity-60 text-on-primary font-label text-label-md transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            {saveSuccessMessage ? (
              <Check className="w-3.5 h-3.5" strokeWidth={2} />
            ) : (
              <Save className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
            <span>
              {isSaving
                ? 'Saving...'
                : saveSuccessMessage
                ? 'Saved'
                : 'Save Trip'}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-control bg-surface border border-border hover:bg-canvas text-on-surface font-label text-label-md transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            <Printer
              className="w-3.5 h-3.5 text-on-surface-muted"
              strokeWidth={1.75}
            />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* c) Dismissible System Transparency Alerts */}
      {visibleAlerts.map((alert) => (
        <div
          key={alert.id}
          role="status"
          className="no-print bg-amber-bg border border-amber-border text-amber-text rounded-control px-3 py-2 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <p className="font-body text-body-sm">{alert.message}</p>
          </div>
          <button
            type="button"
            onClick={() => dismissAlert(alert.id)}
            aria-label="Dismiss notice"
            className="shrink-0 p-1 rounded-sm hover:bg-amber-border/40 transition-colors duration-120 ease-out"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>
      ))}

      {/* d) Day Tabs & Daily Utilization Controls */}
      <div className="no-print flex flex-col gap-2 pt-1">
        <div
          role="tablist"
          aria-label="Trip days"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface rounded-control border border-border self-start"
        >
          {days.map((day, idx) => {
            const active = idx === activeDayIndex;
            const shortDay = (day.weekday || '').slice(0, 3);
            return (
              <button
                key={day.dayNumber}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveDayIndex(idx)}
                className={`px-3 py-1 rounded-control font-label text-label-lg transition-colors duration-120 ease-out ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-muted hover:text-on-surface'
                }`}
              >
                Day {day.dayNumber}
                {shortDay ? ` — ${shortDay}` : ''}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={`font-label text-label-md tabular-nums font-medium ${
                isOverTime ? 'text-amber-text' : 'text-on-surface'
              }`}
            >
              Time Used: {timeUsedHours.toFixed(1)} / {dailyCapHours.toFixed(1)}{' '}
              h
            </span>
            <div className="w-28 h-2 bg-surface border border-border rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-120 ${
                  isOverTime ? 'bg-amber-600' : 'bg-deep-teal'
                }`}
                style={{ width: `${dailyTimePct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={reoptimizeActiveDay}
            disabled={isReoptimizing || currentStops.length <= 1}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-control bg-surface border border-border hover:bg-surface-subtle disabled:opacity-50 disabled:cursor-not-allowed text-on-surface font-label text-label-md font-semibold transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-on-surface-muted ${
                isReoptimizing ? 'animate-spin' : ''
              }`}
              strokeWidth={1.75}
            />
            <span>{isReoptimizing ? 'Optimizing...' : 'Re-Optimize Day'}</span>
          </button>
        </div>
      </div>

      {/* e) Vertical Itinerary Timeline */}
      {currentDay && currentStops.length === 0 ? (
        <div className="bg-surface border border-dashed border-outline rounded-card p-6 text-center flex flex-col items-center gap-2">
          <p className="font-title text-title-sm text-on-surface">
            No stops scheduled for Day {currentDay.dayNumber}
          </p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Enable &ldquo;Show Nearby Spots&rdquo; on the map and click any grey
            dot to add a stop.
          </p>
        </div>
      ) : (
        <div className="relative flex flex-col">
          {currentStops.length > 1 && (
            <div
              className="absolute left-8 top-6 bottom-6 border-l border-dashed border-outline pointer-events-none"
              aria-hidden="true"
            />
          )}

          {currentStops.map((stop, idx) => (
            <div key={stop.id} className="flex flex-col">
              <StopCard
                stop={stop}
                index={idx}
                dayIndex={activeDayIndex}
                daysCount={days.length}
                onMoveDay={moveStopToDay}
                onRemove={removeStopFromDay}
              />

              {stop.nextLeg && (
                <div className="relative z-10 py-2 pl-12 flex items-center">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface border border-border text-on-surface-muted font-label text-label-md tabular-nums">
                    &darr; {stop.nextLeg.distanceKm} km &nbsp;&bull;&nbsp; ~
                    {stop.nextLeg.travelMinutes} min travel
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
