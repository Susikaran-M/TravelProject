import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import { LocateFixed, MapPin, Plus } from 'lucide-react';
import { useTrip } from '../context/TripContext';

const DAY_COLORS = ['#4F46E5', '#0D9488', '#0284C7', '#7C3AED', '#D97706'];

function createStartPinIcon() {
  return L.divIcon({
    className: 'routecraft-div-icon',
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    html: `
      <div style="position:relative;width:34px;height:42px;display:flex;align-items:center;justify-content:center;">
        <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M17 2C8.716 2 2 8.716 2 17c0 10.6 15 23 15 23s15-12.4 15-23C32 8.716 25.284 2 17 2Z" fill="#0D9488" stroke="#FFFFFF" stroke-width="2.5"/>
          <circle cx="17" cy="17" r="5.5" fill="#FFFFFF"/>
        </svg>
      </div>
    `,
  });
}

function createNumberedPinIcon(number, color) {
  return L.divIcon({
    className: 'routecraft-div-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `
      <div style="width:28px;height:28px;border-radius:9999px;background:${color};color:#FFFFFF;border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.22);display:flex;align-items:center;justify-content:center;font-family:Inter,sans-serif;font-size:12px;font-weight:700;">
        ${number}
      </div>
    `,
  });
}

function createNearbyPinIcon() {
  return L.divIcon({
    className: 'routecraft-div-icon',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34],
    html: `
      <div class="transition-transform duration-150 hover:scale-110 origin-bottom" style="width:28px;height:36px;filter:drop-shadow(0 2px 4px rgba(15, 23, 42, 0.28));display:flex;align-items:center;justify-content:center;">
        <svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M14 2.5C7.925 2.5 3 7.425 3 13.5c0 8.25 11 20.5 11 20.5s11-12.25 11-20.5C25 7.425 20.075 2.5 14 2.5Z" fill="#EA580C" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M14 9.5v7.4M10.3 13.2h7.4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
      </div>
    `,
  });
}

function MapViewportSync({ plannerMode, centerLat, centerLng, visibleStops }) {
  const map = useMap();
  const prevKeyRef = useRef('');

  useEffect(() => {
    if (plannerMode === 'setup') {
      const key = `setup-${centerLat.toFixed(3)}-${centerLng.toFixed(3)}`;
      if (prevKeyRef.current !== key) {
        map.flyTo([centerLat, centerLng], 11, { duration: 0.65 });
        prevKeyRef.current = key;
      }
      return;
    }

    if ((visibleStops || []).length > 0) {
      const bounds = L.latLngBounds(visibleStops.map((s) => [s.lat, s.lng]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14 });
    } else {
      map.flyTo([centerLat, centerLng], 12, { duration: 0.6 });
    }
  }, [map, plannerMode, centerLat, centerLng, visibleStops]);

  return null;
}

function SetupClickHandler({ enabled, onPickLocation }) {
  useMapEvents({
    click(e) {
      if (!enabled) return;
      onPickLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function PlannerMap() {
  const {
    plannerMode,
    formState,
    setCustomStartPin,
    activeTrip,
    activeDayIndex,
    mapDayFilter,
    setMapDayFilter,
    showNearby,
    setShowNearby,
    addNearbyStopToDay,
  } = useTrip();

  const tripDays = useMemo(() => activeTrip?.days || [], [activeTrip]);
  const nearbyCandidates = useMemo(
    () => activeTrip?.nearbyCandidates || [],
    [activeTrip]
  );

  const [customTargetDayIdx, setCustomTargetDayIdx] = useState(null);
  const nearbyTargetDayIdx =
    customTargetDayIdx !== null && customTargetDayIdx < tripDays.length
      ? customTargetDayIdx
      : activeDayIndex;

  const startPinIcon = useMemo(() => createStartPinIcon(), []);
  const nearbyPinIcon = useMemo(() => createNearbyPinIcon(), []);

  const centerLat =
    plannerMode === 'itinerary' && activeTrip?.baseLocation?.lat
      ? activeTrip.baseLocation.lat
      : formState.startLat;
  const centerLng =
    plannerMode === 'itinerary' && activeTrip?.baseLocation?.lng
      ? activeTrip.baseLocation.lng
      : formState.startLng;

  const visibleDays = useMemo(() => {
    if (plannerMode !== 'itinerary') return [];
    if (mapDayFilter === 'all') return tripDays;
    const filtered = tripDays[mapDayFilter];
    return filtered ? [filtered] : [];
  }, [plannerMode, tripDays, mapDayFilter]);

  const visibleStops = useMemo(
    () => visibleDays.flatMap((d) => d.stops || []),
    [visibleDays]
  );

  const handleLocateFromMap = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setCustomStartPin(
        pos.coords.latitude,
        pos.coords.longitude,
        `Current Location (${pos.coords.latitude.toFixed(
          3
        )}, ${pos.coords.longitude.toFixed(3)})`
      );
    });
  };

  return (
    <section
      aria-label="Interactive OpenStreetMap"
      className="no-print relative h-[540px] lg:sticky lg:top-14 lg:h-[calc(100vh-56px)] bg-surface-subtle overflow-hidden"
    >
      <MapContainer
        center={[centerLat, centerLng]}
        zoom={11}
        scrollWheelZoom
        className={`w-full h-full z-0 ${
          plannerMode === 'setup' ? 'cursor-crosshair' : ''
        }`}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapViewportSync
          plannerMode={plannerMode}
          centerLat={centerLat}
          centerLng={centerLng}
          visibleStops={visibleStops}
        />

        <SetupClickHandler
          enabled={plannerMode === 'setup'}
          onPickLocation={(lat, lng) =>
            setCustomStartPin(
              lat,
              lng,
              `Custom Pin (${lat.toFixed(3)}, ${lng.toFixed(3)})`
            )
          }
        />

        {/* Setup Mode: Custom Start Pin + 35 km Dashed Radius */}
        {plannerMode === 'setup' && (
          <>
            <Circle
              center={[formState.startLat, formState.startLng]}
              radius={35000}
              pathOptions={{
                color: '#0D9488',
                fillColor: '#0D9488',
                fillOpacity: 0.08,
                weight: 2,
                dashArray: '7 6',
              }}
            />
            <Marker
              position={[formState.startLat, formState.startLng]}
              icon={startPinIcon}
            >
              <Popup>
                <div className="p-3 flex flex-col gap-1">
                  <span className="font-title text-title-sm text-on-surface">
                    Trip Start Point
                  </span>
                  <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    35 km search radius around {formState.startLat.toFixed(3)},{' '}
                    {formState.startLng.toFixed(3)}
                  </span>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Itinerary Mode: Day Polylines + Numbered Pins */}
        {plannerMode === 'itinerary' &&
          tripDays.map((day, dIdx) => {
            if (mapDayFilter !== 'all' && mapDayFilter !== dIdx) return null;
            const color = day.color || DAY_COLORS[dIdx % DAY_COLORS.length];
            const stops = day.stops || [];
            const positions = stops.map((s) => [s.lat, s.lng]);

            return (
              <div key={day.dayNumber}>
                {positions.length > 1 && (
                  <Polyline
                    positions={positions}
                    pathOptions={{
                      color,
                      weight: 3.5,
                      dashArray: dIdx % 2 === 1 ? '6 4' : undefined,
                      opacity: 0.9,
                    }}
                  />
                )}

                {stops.map((stop, sIdx) => {
                  const fee = Number(stop.entryFeeInr ?? stop.ticketCostInr ?? 0);
                  return (
                    <Marker
                      key={`${day.dayNumber}-${stop.id}`}
                      position={[stop.lat, stop.lng]}
                      icon={createNumberedPinIcon(sIdx + 1, color)}
                    >
                      <Popup>
                        <div className="p-3.5 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm uppercase tracking-wide text-on-surface-muted">
                              Day {day.dayNumber} &bull; Stop {sIdx + 1}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-canvas border border-border text-on-surface-muted font-label text-label-sm">
                              {stop.category}
                            </span>
                          </div>
                          <h4 className="font-title text-title-sm text-on-surface">
                            {stop.name}
                          </h4>
                          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                            Visit: {Number(stop.visitHours || 1).toFixed(1)} h
                            &bull; {fee > 0 ? `INR ${fee}` : 'Free'}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </div>
            );
          })}

        {/* Nearby Unscheduled Spots (Sunset Coral Teardrop Pins + "+ Add to Day" Popup) */}
        {plannerMode === 'itinerary' &&
          showNearby &&
          nearbyCandidates.map((poi) => {
            const fee = Number(poi.entryFeeInr ?? poi.ticketCostInr ?? 0);
            const openNote = poi.closedDay
              ? `Closed ${poi.closedDay}`
              : poi.openDaysNote || 'Open Daily';

            return (
              <Marker
                key={`nearby-${poi.id}`}
                position={[poi.lat, poi.lng]}
                icon={nearbyPinIcon}
              >
                <Popup>
                  <div className="p-4 flex flex-col gap-2">
                    <div className="flex flex-col gap-1">
                      <h4 className="font-title text-title-sm text-on-surface">
                        {poi.name}
                      </h4>
                      <span className="self-start inline-flex items-center px-2 py-0.5 rounded-full bg-canvas border border-border text-on-surface-muted font-label text-label-md">
                        {poi.category}
                      </span>
                    </div>

                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Visit: {Number(poi.visitHours || 1).toFixed(1)} h &bull;{' '}
                      {fee > 0 ? `INR ${fee}` : 'Free'} &bull; {openNote}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      {tripDays.length > 1 && (
                        <select
                          aria-label={`Select day for ${poi.name}`}
                          value={nearbyTargetDayIdx}
                          onChange={(e) =>
                            setCustomTargetDayIdx(Number(e.target.value))
                          }
                          className="px-2 py-1.5 rounded-control bg-canvas border border-border text-on-surface font-label text-label-md focus:outline-none focus:border-deep-teal"
                        >
                          {tripDays.map((d, idx) => (
                            <option key={d.dayNumber} value={idx}>
                              Day {d.dayNumber}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          addNearbyStopToDay(poi, nearbyTargetDayIdx);
                        }}
                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-control bg-primary hover:bg-deep-teal-hover text-on-primary font-label text-label-md font-semibold transition-colors duration-120 ease-out"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                        <span>Add to Day {nearbyTargetDayIdx + 1}</span>
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>

      {/* Setup Mode Floating Overlay Controls */}
      {plannerMode === 'setup' && (
        <>
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[400] bg-surface border border-border rounded-full px-4 py-2 shadow-md flex items-center gap-2 whitespace-nowrap pointer-events-none">
            <MapPin
              className="w-4 h-4 text-deep-teal shrink-0"
              strokeWidth={1.75}
            />
            <span className="font-label text-label-md text-on-surface">
              Click anywhere on the map to drop a custom start pin (35 km
              radius)
            </span>
          </div>

          <button
            type="button"
            onClick={handleLocateFromMap}
            aria-label="Snap to current location"
            title="Snap to current location"
            className="absolute bottom-20 right-3 z-[400] w-10 h-10 rounded-full bg-surface border border-border shadow-md flex items-center justify-center text-deep-teal hover:bg-canvas transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal"
          >
            <LocateFixed className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </>
      )}

      {/* Itinerary Mode Floating Map Controls */}
      {plannerMode === 'itinerary' && activeTrip && (
        <>
          {/* Top-Left Day Filter Pills */}
          <div className="absolute top-4 left-4 z-[400] bg-surface border border-border rounded-full p-1 shadow-md flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setMapDayFilter('all')}
              className={`px-3 py-1 rounded-full font-label text-label-md transition-colors duration-120 ease-out ${
                mapDayFilter === 'all'
                  ? 'bg-primary text-on-primary font-semibold'
                  : 'text-on-surface-muted hover:text-on-surface font-medium'
              }`}
            >
              All Days
            </button>
            {tripDays.map((day, idx) => (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => setMapDayFilter(idx)}
                className={`px-3 py-1 rounded-full font-label text-label-md transition-colors duration-120 ease-out ${
                  mapDayFilter === idx
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'text-on-surface-muted hover:text-on-surface font-medium'
                }`}
              >
                Day {day.dayNumber}
              </button>
            ))}
          </div>

          {/* Top-Right Show Nearby Spots Toggle */}
          <div className="absolute top-4 right-4 z-[400] bg-surface border border-border rounded-full px-3 py-2 shadow-md flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={showNearby}
              aria-label="Show Nearby Spots"
              onClick={() => setShowNearby((prev) => !prev)}
              className={`w-9 h-5 rounded-full p-0.5 flex items-center transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal ${
                showNearby
                  ? 'bg-deep-teal justify-end'
                  : 'bg-outline justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-surface shadow-sm block" />
            </button>
            <span className="inline-flex items-center gap-1.5 font-label text-label-md font-medium text-on-surface">
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] shrink-0"
                aria-hidden="true"
              >
                <MapPin
                  className="w-3 h-3 text-[#EA580C]"
                  strokeWidth={2.25}
                />
              </span>
              <span>Show Nearby Spots</span>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
