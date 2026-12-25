import axios from 'axios';
import mockData from '../data/mockItinerary.json';

/**
 * Axios client pre-configured for future Spring Boot REST endpoints.
 * Set VITE_API_BASE_URL in .env when switching from mock data to live backend.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const STORAGE_KEYS = {
  SAVED_TRIPS: 'routecraft_saved_trips_v2',
  USER: 'routecraft_user_v1',
};

const SIMULATED_DELAY_MS = 350;
const DAY_COLORS = ['#4F46E5', '#0D9488', '#0284C7', '#7C3AED', '#D97706'];
const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const sleep = (ms = SIMULATED_DELAY_MS) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Compute great-circle distance in kilometers between two coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Compute road-adjusted distance and travel time using meta factors.
 */
function computeLeg(fromStop, toStop) {
  const circuityFactor = mockData?.meta?.circuityFactor || 1.3;
  const urbanSpeedKmph = mockData?.meta?.urbanSpeedKmph || 25.0;
  const rawKm = haversineKm(fromStop.lat, fromStop.lng, toStop.lat, toStop.lng);
  const distanceKm = Number((rawKm * circuityFactor).toFixed(1));
  const travelMinutes = Math.max(
    3,
    Math.round((distanceKm / urbanSpeedKmph) * 60)
  );
  return { distanceKm, travelMinutes };
}

/**
 * Recompute stopOrder, nextLeg, and stats for a single day's stops.
 */
export function computeDayMetrics(stops, dailyTimeCapHours = 9.0) {
  const safeStops = Array.isArray(stops) ? stops : [];
  let totalDistanceKm = 0;
  let visitHours = 0;
  let travelMinutes = 0;
  let dayEntryFeeInr = 0;

  const enrichedStops = safeStops.map((stop, idx) => {
    const stopVisitHours = Number(stop.visitHours || 1);
    const stopFee = Number(stop.entryFeeInr ?? stop.ticketCostInr ?? 0);
    visitHours += stopVisitHours;
    dayEntryFeeInr += stopFee;

    let nextLeg = null;
    if (idx < safeStops.length - 1) {
      nextLeg = computeLeg(stop, safeStops[idx + 1]);
      totalDistanceKm += nextLeg.distanceKm;
      travelMinutes += nextLeg.travelMinutes;
    }

    return {
      ...stop,
      entryFeeInr: stopFee,
      visitHours: stopVisitHours,
      stopOrder: idx + 1,
      nextLeg,
    };
  });

  const totalTimeHours = Number((visitHours + travelMinutes / 60).toFixed(1));

  return {
    stops: enrichedStops,
    stats: {
      stopCount: enrichedStops.length,
      totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
      visitHours: Number(visitHours.toFixed(1)),
      travelMinutes,
      totalTimeHours,
      dailyTimeCapHours: Number(dailyTimeCapHours),
      dayEntryFeeInr,
    },
  };
}

/**
 * Recompute summary totals across all days of an itinerary.
 */
export function computeItinerarySummary(
  days,
  totalTripBudgetInr = null,
  inferenceTimeMs = 34.2
) {
  const safeDays = Array.isArray(days) ? days : [];
  const totals = safeDays.reduce(
    (acc, day) => {
      const stats = day?.stats || {};
      acc.totalStops += stats.stopCount ?? (day?.stops || []).length;
      acc.totalDistanceKm = Number(
        (acc.totalDistanceKm + (stats.totalDistanceKm || 0)).toFixed(1)
      );
      acc.totalEntryFeeInr += stats.dayEntryFeeInr || 0;
      return acc;
    },
    { totalStops: 0, totalDistanceKm: 0, totalEntryFeeInr: 0 }
  );

  return {
    totalDays: safeDays.length,
    totalStops: totals.totalStops,
    totalDistanceKm: totals.totalDistanceKm,
    totalEntryFeeInr: totals.totalEntryFeeInr,
    totalTripBudgetInr,
    inferenceTimeMs,
  };
}

function getDateMeta(startDateStr, offsetDays) {
  const base = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const date = new Date(safeBase);
  date.setDate(safeBase.getDate() + offsetDays);
  const weekday = WEEKDAY_LONG[date.getDay()];
  return {
    dayNumber: offsetDays + 1,
    date: date.toISOString().slice(0, 10),
    weekday,
    shortLabel: `${weekday.slice(0, 3)}, ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}`,
  };
}

function formatDateRangeLabel(days) {
  const safeDays = Array.isArray(days) ? days : [];
  if (safeDays.length === 0) return '';
  const first = safeDays[0];
  const last = safeDays[safeDays.length - 1];
  const d1 = new Date(`${first.date}T00:00:00`);
  const d2 = new Date(`${last.date}T00:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) {
    return `${safeDays.length} Days`;
  }
  const fStr = `${WEEKDAY_LONG[d1.getDay()].slice(0, 3)}, ${d1.getDate()} ${
    MONTH_SHORT[d1.getMonth()]
  }`;
  if (safeDays.length === 1) return `${fStr} ${d1.getFullYear()}`;
  const lStr = `${WEEKDAY_LONG[d2.getDay()].slice(0, 3)}, ${d2.getDate()} ${
    MONTH_SHORT[d2.getMonth()]
  } ${d2.getFullYear()}`;
  return `${fStr} – ${lStr}`;
}

function resolveNearestCityId(lat, lng) {
  const cities = mockData?.cities || [];
  if (cities.length === 0) return 'chennai';
  let best = cities[0];
  let bestDist = Infinity;
  for (const city of cities) {
    const d = haversineKm(lat, lng, city.lat, city.lng);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return best.cityId;
}

function orderStopsNearestNeighbor(stops, originLat, originLng) {
  const safeStops = Array.isArray(stops) ? [...stops] : [];
  if (safeStops.length <= 1) return safeStops;

  const remaining = [...safeStops];
  const ordered = [];
  let currentLat = originLat;
  let currentLng = originLng;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(
        currentLat,
        currentLng,
        remaining[i].lat,
        remaining[i].lng
      );
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [picked] = remaining.splice(bestIdx, 1);
    ordered.push(picked);
    currentLat = picked.lat;
    currentLng = picked.lng;
  }

  return ordered;
}

function readStoredSavedTrips() {
  const fallback = mockData?.savedTrips || [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_TRIPS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SAVED_TRIPS, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredSavedTrips(trips) {
  try {
    localStorage.setItem(STORAGE_KEYS.SAVED_TRIPS, JSON.stringify(trips));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Fetch available cities from mockItinerary.json.
 */
export async function getCities() {
  await sleep(160);
  const rawCities = mockData?.cities || [];
  return rawCities.map((city) => ({
    ...city,
    label: `${city.name}, ${city.state}`,
  }));
}

/**
 * Return sample prompt chips from mockItinerary.json.
 */
export function getSamplePrompts() {
  return mockData?.samplePrompts || [];
}

/**
 * Hydrate a savedTrip summary item into a full itinerary object when opened.
 */
export function hydrateSavedTripToItinerary(savedTrip) {
  if (!savedTrip) return null;
  if (Array.isArray(savedTrip.days) && savedTrip.days.length > 0) {
    return savedTrip;
  }
  const base =
    mockData?.itinerariesByCity?.[savedTrip.cityId] ||
    Object.values(mockData?.itinerariesByCity || {})[0];
  if (!base) return null;

  const cloned = deepClone(base);
  return {
    ...cloned,
    tripId: savedTrip.savedTripId || cloned.tripId,
    savedTripId: savedTrip.savedTripId,
    title: savedTrip.title || `${cloned.cityName} Itinerary`,
    createdAt: savedTrip.createdAt,
  };
}

/**
 * Generate or adapt an itinerary from mockItinerary.json for the requested city & constraints.
 */
export async function generateItinerary(params = {}) {
  await sleep(SIMULATED_DELAY_MS);

  const itinerariesMap = mockData?.itinerariesByCity || {};
  const cities = mockData?.cities || [];

  let resolvedCityId = params.cityId;
  const isCustomPin = Boolean(params.hasCustomPin || params.isCustomPin);

  if (
    isCustomPin &&
    Number.isFinite(params.startLat) &&
    Number.isFinite(params.startLng)
  ) {
    resolvedCityId = resolveNearestCityId(params.startLat, params.startLng);
  }

  if (!resolvedCityId || !itinerariesMap[resolvedCityId]) {
    resolvedCityId =
      cities[0]?.cityId || Object.keys(itinerariesMap)[0] || 'chennai';
  }

  const baseRaw = itinerariesMap[resolvedCityId];
  if (!baseRaw) {
    throw new Error('No itinerary template found for the selected city.');
  }

  const template = deepClone(baseRaw);
  const cityMeta = cities.find((c) => c.cityId === resolvedCityId);

  const requestedDays = Math.min(
    5,
    Math.max(
      1,
      Number(params.days ?? params.tripDays) ||
        template.request?.tripDays ||
        2
    )
  );
  const dailyTimeCapHours = Math.min(
    14,
    Math.max(
      2,
      Number(params.dailyTimeCap ?? params.dailyTimeCapHours) ||
        template.request?.dailyTimeCapHours ||
        9.0
    )
  );
  const hasBudgetCap =
    params.totalBudgetInr !== '' &&
    params.totalBudgetInr !== null &&
    params.totalBudgetInr !== undefined;
  const totalTripBudgetInr = hasBudgetCap
    ? Math.max(0, Number(params.totalBudgetInr))
    : null;

  const startDate =
    params.startDate || template.request?.startDate || '2026-12-16';
  const prompt = (params.prompt ?? template.request?.prompt ?? '').trim();

  const startLat = Number.isFinite(params.startLat)
    ? params.startLat
    : template.baseLocation?.lat ?? cityMeta?.lat ?? 13.052;
  const startLng = Number.isFinite(params.startLng)
    ? params.startLng
    : template.baseLocation?.lng ?? cityMeta?.lng ?? 80.25;

  const baseDays = Array.isArray(template.days) ? template.days : [];
  let nearbyPool = Array.isArray(template.nearbyCandidates)
    ? [...template.nearbyCandidates]
    : [];
  const alerts = Array.isArray(template.transparencyAlerts)
    ? [...template.transparencyAlerts]
    : [];

  let workingDays = [];

  if (requestedDays <= baseDays.length) {
    workingDays = baseDays.slice(0, requestedDays);
    const trimmedStops = baseDays
      .slice(requestedDays)
      .flatMap((d) => d.stops || []);
    const existingNearbyIds = new Set(nearbyPool.map((p) => p.id));
    for (const stop of trimmedStops) {
      if (!existingNearbyIds.has(stop.id)) {
        nearbyPool.unshift(stop);
        existingNearbyIds.add(stop.id);
      }
    }
  } else {
    workingDays = [...baseDays];
    for (let d = baseDays.length; d < requestedDays; d++) {
      const extraStops = [];
      let estHours = 0;
      const remainingPool = [];
      for (const candidate of nearbyPool) {
        const candidateHours = Number(candidate.visitHours || 1.5);
        if (
          extraStops.length < 3 &&
          estHours + candidateHours + 0.3 <= dailyTimeCapHours
        ) {
          extraStops.push(candidate);
          estHours += candidateHours + 0.3;
        } else {
          remainingPool.push(candidate);
        }
      }
      nearbyPool = remainingPool;
      workingDays.push({
        dayNumber: d + 1,
        color: DAY_COLORS[d % DAY_COLORS.length],
        zoneLabel: 'Extended Exploration',
        stops: extraStops,
      });
    }
  }

  // Enforce budget cap gently if user set a tight budget (e.g. Free / INR 0)
  if (totalTripBudgetInr !== null) {
    let runningFee = workingDays
      .flatMap((d) => d.stops || [])
      .reduce((sum, s) => sum + Number(s.entryFeeInr ?? 0), 0);

    if (runningFee > totalTripBudgetInr) {
      let movedForBudget = 0;
      for (let dIdx = workingDays.length - 1; dIdx >= 0; dIdx--) {
        if (runningFee <= totalTripBudgetInr) break;
        const kept = [];
        const dayStops = workingDays[dIdx].stops || [];
        // Remove paid stops from the end if budget exceeded
        for (let i = 0; i < dayStops.length; i++) {
          const stop = dayStops[i];
          const fee = Number(stop.entryFeeInr ?? 0);
          if (fee > 0 && runningFee > totalTripBudgetInr) {
            runningFee -= fee;
            movedForBudget += 1;
            if (!nearbyPool.some((p) => p.id === stop.id)) {
              nearbyPool.unshift(stop);
            }
          } else {
            kept.push(stop);
          }
        }
        workingDays[dIdx] = { ...workingDays[dIdx], stops: kept };
      }

      if (movedForBudget > 0) {
        alerts.unshift({
          id: `alert-budget-${Date.now()}`,
          type: 'budget_filter',
          severity: 'info',
          message: `Moved ${movedForBudget} ticketed ${
            movedForBudget === 1 ? 'stop' : 'stops'
          } to Nearby Spots to stay within your INR ${totalTripBudgetInr.toLocaleString(
            'en-IN'
          )} budget.`,
        });
      }
    }
  }

  const finalDays = workingDays.map((day, idx) => {
    const dateMeta = getDateMeta(startDate, idx);
    const metrics = computeDayMetrics(day.stops || [], dailyTimeCapHours);
    return {
      dayNumber: idx + 1,
      date: dateMeta.date,
      weekday: dateMeta.weekday,
      color: day.color || DAY_COLORS[idx % DAY_COLORS.length],
      zoneLabel: day.zoneLabel || `Day ${idx + 1} Zone`,
      ...metrics,
    };
  });

  const summary = computeItinerarySummary(
    finalDays,
    totalTripBudgetInr,
    template.summary?.inferenceTimeMs || 34.2
  );

  const cityLabel =
    cityMeta ? `${cityMeta.name}, ${cityMeta.state}` : `${template.cityName}, ${template.state}`;

  return {
    ...template,
    tripId: `trip-${resolvedCityId}-${Date.now()}`,
    cityId: resolvedCityId,
    cityName: cityMeta?.name || template.cityName,
    state: cityMeta?.state || template.state,
    baseLocation: {
      label: isCustomPin
        ? params.cityLabel || `Custom Pin near ${cityMeta?.name || template.cityName}`
        : cityLabel,
      lat: startLat,
      lng: startLng,
      isCustomPin,
    },
    request: {
      prompt,
      startDate,
      tripDays: requestedDays,
      dailyTimeCapHours,
      totalTripBudgetInr,
      searchRadiusKm: mockData?.meta?.defaultRadiusKm || 35,
    },
    summary,
    transparencyAlerts: alerts,
    days: finalDays,
    nearbyCandidates: nearbyPool,
  };
}

/**
 * Re-optimize a single day's stop sequence using nearest-neighbor ordering.
 */
export async function reoptimizeDay(
  dayStops,
  origin = null,
  dailyTimeCapHours = 9.0
) {
  await sleep(SIMULATED_DELAY_MS);
  const safeStops = Array.isArray(dayStops) ? dayStops : [];
  if (safeStops.length <= 1) {
    return computeDayMetrics(safeStops, dailyTimeCapHours);
  }
  const startLat = origin?.lat ?? safeStops[0].lat;
  const startLng = origin?.lng ?? safeStops[0].lng;
  const reordered = orderStopsNearestNeighbor(safeStops, startLat, startLng);
  return computeDayMetrics(reordered, dailyTimeCapHours);
}

/**
 * Retrieve all saved trips (hydrated with full days & metrics when opened).
 */
export async function getSavedTrips() {
  await sleep(SIMULATED_DELAY_MS);
  const stored = readStoredSavedTrips();
  return (stored || []).map((trip) => hydrateSavedTripToItinerary(trip) || trip);
}

/**
 * Save or update a trip in storage.
 */
export async function saveTrip(trip) {
  await sleep(SIMULATED_DELAY_MS);
  const stored = readStoredSavedTrips();
  const id = trip.savedTripId || trip.tripId || `saved-${Date.now()}`;
  const days = Array.isArray(trip.days) ? trip.days : [];
  const summary = trip.summary || computeItinerarySummary(days, trip.request?.totalTripBudgetInr);

  const payload = {
    ...trip,
    savedTripId: id,
    tripId: trip.tripId || id,
    cityId: trip.cityId,
    cityName: trip.cityName,
    title:
      trip.title ||
      `${trip.cityName} ${days.length}-Day Itinerary`,
    dateRange: trip.dateRange || formatDateRangeLabel(days),
    tripDays: trip.request?.tripDays || days.length,
    promptSnippet:
      trip.promptSnippet ||
      trip.request?.prompt ||
      `${trip.cityName} multi-day route`,
    totalStops: summary.totalStops,
    totalDistanceKm: summary.totalDistanceKm,
    totalEntryFeeInr: summary.totalEntryFeeInr,
    totalTripBudgetInr:
      trip.request?.totalTripBudgetInr ?? summary.totalTripBudgetInr ?? null,
    createdAt: trip.createdAt || new Date().toISOString(),
  };

  const existingIdx = stored.findIndex(
    (t) => (t.savedTripId || t.tripId) === id
  );
  const nextTrips =
    existingIdx >= 0
      ? stored.map((t, idx) => (idx === existingIdx ? payload : t))
      : [payload, ...stored];

  writeStoredSavedTrips(nextTrips);
  return payload;
}

/**
 * Delete a saved trip by ID.
 */
export async function deleteTrip(id) {
  await sleep(250);
  const stored = readStoredSavedTrips();
  const nextTrips = (stored || []).filter(
    (t) => (t.savedTripId || t.tripId || t.id) !== id
  );
  writeStoredSavedTrips(nextTrips);
  return { deletedId: id };
}

/**
 * Sign in or register a user account (mocked cleanly for future Spring Boot auth).
 */
export async function signIn(email, password, mode = 'signin') {
  await sleep(SIMULATED_DELAY_MS);
  const cleanEmail = (email || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid email address.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const namePart = cleanEmail.split('@')[0];
  const displayName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
  const user = {
    id: `usr-${Date.now()}`,
    email: cleanEmail,
    name: displayName,
    mode,
  };

  try {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  } catch {
    // Ignore storage errors
  }

  return user;
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStoredUser() {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER);
  } catch {
    // Ignore storage errors
  }
}
