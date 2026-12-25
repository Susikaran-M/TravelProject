import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Landmark,
  Printer,
  Search,
  Shield,
  Trash2,
  Trees,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';

function CategoryTileIcon({ cityId }) {
  if (cityId === 'bengaluru') {
    return <Trees className="w-4 h-4" strokeWidth={1.75} />;
  }
  if (cityId === 'kochi') {
    return <Compass className="w-4 h-4" strokeWidth={1.75} />;
  }
  return <Landmark className="w-4 h-4" strokeWidth={1.75} />;
}

function SavedTripsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-56 bg-surface border border-border rounded-card p-5"
        />
      ))}
    </div>
  );
}

export default function SavedTripsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useAuth();
  const {
    savedTrips,
    savedTripsLoading,
    savedTripsError,
    loadSavedTripIntoPlanner,
    deleteSavedTrip,
    startNewTripSetup,
  } = useTrip();

  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [deletingId, setDeletingId] = useState(null);

  const visibleTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = savedTrips || [];
    const filtered = list.filter((trip) => {
      if (!q) return true;
      const haystack = `${trip.cityName || ''} ${trip.title || ''} ${
        trip.promptSnippet || ''
      } ${trip.request?.prompt || ''}`.toLowerCase();
      return haystack.includes(q);
    });

    const sorted = [...filtered];
    if (sortBy === 'oldest') {
      sorted.sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      );
    } else if (sortBy === 'distance') {
      sorted.sort(
        (a, b) =>
          (a.totalDistanceKm ?? a.summary?.totalDistanceKm ?? 0) -
          (b.totalDistanceKm ?? b.summary?.totalDistanceKm ?? 0)
      );
    } else {
      sorted.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
    }
    return sorted;
  }, [savedTrips, query, sortBy]);

  const handlePlanNew = () => {
    startNewTripSetup();
    navigate('/');
  };

  const handleOpenTrip = (trip) => {
    loadSavedTripIntoPlanner(trip);
    navigate('/');
  };

  const handlePrintTrip = (trip) => {
    loadSavedTripIntoPlanner(trip);
    navigate('/');
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const handleDeleteTrip = async (id) => {
    setDeletingId(id);
    await deleteSavedTrip(id);
    setDeletingId(null);
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Header Bar */}
      <section
        aria-label="Saved trips header"
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="font-headline text-headline-lg text-on-surface">
              My Saved Trips
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-on-surface-muted font-label text-label-md tabular-nums">
              {visibleTrips.length}{' '}
              {visibleTrips.length === 1 ? 'trip' : 'trips'}
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-muted">
            Reopen, edit, or print your saved itineraries.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePlanNew}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-control bg-primary hover:bg-deep-teal-hover text-on-primary font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2"
        >
          <span>+ Plan New Trip</span>
        </button>
      </section>

      {/* Filter & Search Strip */}
      <section
        aria-label="Filter saved trips"
        className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
      >
        <div className="relative flex-1 max-w-md flex items-center">
          <Search
            className="w-4 h-4 text-on-surface-muted absolute left-3 pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            id="trip-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by city or interest..."
            aria-label="Search by city or interest"
            className="w-full pl-9 pr-3 py-2 bg-surface border border-border rounded-control font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="trip-sort"
            className="font-label text-label-md text-on-surface-muted"
          >
            Sort:
          </label>
          <select
            id="trip-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 bg-surface border border-border rounded-control font-label text-label-md text-on-surface focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="distance">Shortest Distance</option>
          </select>
        </div>
      </section>

      {/* Error Banner */}
      {savedTripsError && (
        <div
          role="alert"
          className="bg-amber-bg border border-amber-border text-amber-text rounded-control px-4 py-3 font-body text-body-sm"
        >
          {savedTripsError}
        </div>
      )}

      {/* Cards Grid / Loading / Empty State */}
      {savedTripsLoading ? (
        <SavedTripsSkeleton />
      ) : visibleTrips.length === 0 ? (
        <section className="bg-surface border border-border rounded-card p-10 text-center flex flex-col items-center gap-3">
          <h2 className="font-headline text-headline-md text-on-surface">
            {query ? 'No matching saved trips' : 'No saved trips yet'}
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted max-w-md">
            {query
              ? 'Try clearing your search filter or plan a new multi-day city itinerary.'
              : 'Plan a trip for Chennai, Bengaluru, Kochi, Jaipur, or New Delhi and save it here.'}
          </p>
          <button
            type="button"
            onClick={query ? () => setQuery('') : handlePlanNew}
            className="px-4 py-2 rounded-control bg-primary hover:bg-deep-teal-hover text-on-primary font-label text-label-lg transition-colors duration-120 ease-out"
          >
            {query ? 'Clear Search' : '+ Plan New Trip'}
          </button>
        </section>
      ) : (
        <section
          aria-label="Saved itineraries"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch"
        >
          {visibleTrips.map((trip) => {
            const tripId = trip.savedTripId || trip.tripId || trip.id;
            const days = trip.days || [];
            const tripDays = trip.tripDays || trip.request?.tripDays || days.length;
            const totalStops = trip.totalStops ?? trip.summary?.totalStops ?? 0;
            const totalDistanceKm =
              trip.totalDistanceKm ?? trip.summary?.totalDistanceKm ?? 0;
            const totalFee =
              trip.totalEntryFeeInr ?? trip.summary?.totalEntryFeeInr ?? 0;
            const totalBudget =
              trip.totalTripBudgetInr ??
              trip.request?.totalTripBudgetInr ??
              trip.summary?.totalTripBudgetInr;

            const firstDay = days[0];
            const lastDay = days[days.length - 1];
            const firstShort = (firstDay?.weekday || '').slice(0, 3);
            const lastShort = (lastDay?.weekday || '').slice(0, 3);
            const dayRange =
              firstShort && lastShort && firstDay !== lastDay
                ? `(${firstShort}–${lastShort})`
                : firstShort
                ? `(${firstShort})`
                : '';

            const hasBudget =
              totalBudget !== null &&
              totalBudget !== undefined &&
              totalBudget !== '';
            const budgetText = hasBudget
              ? `INR ${totalFee} / ${Number(totalBudget).toLocaleString('en-IN')}`
              : `INR ${totalFee}`;

            const snippet =
              trip.promptSnippet ||
              trip.request?.prompt ||
              trip.dateRange ||
              '';

            return (
              <article
                key={tripId}
                className="bg-surface border border-border rounded-card p-5 flex flex-col justify-between gap-4 h-full"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-3 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
                        {trip.cityName}
                      </span>
                      <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                        &bull; {tripDays} {tripDays === 1 ? 'Day' : 'Days'}{' '}
                        {dayRange}
                      </span>
                    </div>
                    <span
                      className="w-8 h-8 rounded-control bg-canvas border border-border flex items-center justify-center text-deep-teal shrink-0"
                      aria-hidden="true"
                    >
                      <CategoryTileIcon cityId={trip.cityId} />
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      {trip.title}
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted line-clamp-1">
                      {snippet}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-border">
                    <p className="font-label text-label-md text-on-surface-muted tabular-nums">
                      {totalStops} Stops &nbsp;&bull;&nbsp; {totalDistanceKm} km
                      &nbsp;&bull;&nbsp; {budgetText}
                    </p>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleOpenTrip(trip)}
                    className="inline-flex items-center justify-center px-4 py-1.5 rounded-control bg-primary-container hover:bg-primary text-on-primary-container hover:text-on-primary font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
                  >
                    Open Trip
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePrintTrip(trip)}
                      aria-label={`Print ${trip.cityName} trip`}
                      title="Print / PDF"
                      className="p-2 rounded-control text-on-surface-muted hover:text-on-surface hover:bg-canvas transition-colors duration-120 ease-out"
                    >
                      <Printer className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === tripId}
                      onClick={() => handleDeleteTrip(tripId)}
                      aria-label={`Delete ${trip.cityName} trip`}
                      title="Delete trip"
                      className="p-2 rounded-control text-on-surface-muted hover:text-on-surface hover:bg-canvas disabled:opacity-50 transition-colors duration-120 ease-out"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </section>
      )}

      {/* Bottom Dashed Guest Sync Note */}
      <section
        aria-label="Guest sync note"
        className="border border-dashed border-outline rounded-card bg-surface/60 px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <span
            className="w-9 h-9 rounded-full bg-canvas border border-border flex items-center justify-center text-deep-teal shrink-0"
            aria-hidden="true"
          >
            <Shield className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="font-body text-body-sm text-on-surface">
              {isAuthenticated
                ? 'Your saved itineraries are synced to your RouteCraft session.'
                : 'Saved itineraries are stored locally in your browser.'}
            </p>
            <p className="font-label text-label-md text-on-surface-muted">
              {isAuthenticated
                ? 'Ready to explore another destination?'
                : 'Sign in anytime to back up trips and open them from another device.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="inline-flex items-center justify-center px-3 py-1.5 rounded-control bg-primary-container hover:bg-primary text-on-primary-container hover:text-on-primary font-label text-label-md transition-colors duration-120 ease-out"
            >
              Sign In
            </button>
          )}
          <button
            type="button"
            onClick={handlePlanNew}
            className="inline-flex items-center justify-center px-4 py-1.5 rounded-control bg-surface border border-border hover:bg-canvas text-on-surface font-label text-label-md transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            + Start Another City
          </button>
        </div>
      </section>
    </main>
  );
}
