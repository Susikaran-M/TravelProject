import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  computeDayMetrics,
  computeItinerarySummary,
  deleteTrip as apiDeleteTrip,
  generateItinerary as apiGenerateItinerary,
  getCities as apiGetCities,
  getSavedTrips as apiGetSavedTrips,
  hydrateSavedTripToItinerary,
  reoptimizeDay as apiReoptimizeDay,
  saveTrip as apiSaveTrip,
} from '../services/tripApi';

const TripContext = createContext(null);

const DEFAULT_FORM = {
  cityId: 'chennai',
  cityLabel: 'Chennai, Tamil Nadu',
  startLat: 13.052,
  startLng: 80.25,
  hasCustomPin: false,
  startDate: '2026-12-16',
  days: 2,
  dailyTimeCap: 9,
  totalBudgetInr: '1000',
  prompt: '',
};

export function TripProvider({ children }) {
  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [formState, setFormState] = useState(DEFAULT_FORM);

  const [plannerMode, setPlannerMode] = useState('setup'); // 'setup' | 'itinerary'
  const [activeTrip, setActiveTrip] = useState(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [mapDayFilter, setMapDayFilter] = useState('all'); // 'all' | number (0-based day index)
  const [showNearby, setShowNearby] = useState(true);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isReoptimizing, setIsReoptimizing] = useState(false);
  const [plannerError, setPlannerError] = useState('');
  const [dismissedAlertIds, setDismissedAlertIds] = useState([]);

  const [savedTrips, setSavedTrips] = useState([]);
  const [savedTripsLoading, setSavedTripsLoading] = useState(true);
  const [savedTripsError, setSavedTripsError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      try {
        const [loadedCities, loadedSaved] = await Promise.all([
          apiGetCities(),
          apiGetSavedTrips(),
        ]);
        if (!active) return;
        setCities(Array.isArray(loadedCities) ? loadedCities : []);
        setSavedTrips(Array.isArray(loadedSaved) ? loadedSaved : []);
      } catch (err) {
        if (!active) return;
        setSavedTripsError(err?.message || 'Failed to load travel data.');
      } finally {
        if (active) {
          setCitiesLoading(false);
          setSavedTripsLoading(false);
        }
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const updateFormField = useCallback((field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  }, []);

  const selectCity = useCallback(
    (cityId) => {
      const city = (cities || []).find((c) => c.cityId === cityId);
      if (!city) return;
      const label = city.label || `${city.name}, ${city.state}`;
      setFormState((prev) => ({
        ...prev,
        cityId: city.cityId,
        cityLabel: label,
        startLat: city.lat,
        startLng: city.lng,
        hasCustomPin: false,
      }));
    },
    [cities]
  );

  const setCustomStartPin = useCallback((lat, lng, label) => {
    setFormState((prev) => ({
      ...prev,
      startLat: Number(lat.toFixed(5)),
      startLng: Number(lng.toFixed(5)),
      hasCustomPin: true,
      cityLabel: label || prev.cityLabel,
    }));
  }, []);

  const generateTrip = useCallback(async () => {
    setIsGenerating(true);
    setPlannerError('');
    setSaveSuccessMessage('');
    setDismissedAlertIds([]);

    try {
      const generated = await apiGenerateItinerary({
        cityId: formState.cityId,
        cityLabel: formState.cityLabel,
        startLat: formState.startLat,
        startLng: formState.startLng,
        hasCustomPin: formState.hasCustomPin,
        startDate: formState.startDate,
        days: formState.days,
        dailyTimeCap: formState.dailyTimeCap,
        totalBudgetInr: formState.totalBudgetInr,
        prompt: formState.prompt,
      });

      setActiveTrip(generated);
      setActiveDayIndex(0);
      setMapDayFilter('all');
      setShowNearby(true);
      setPlannerMode('itinerary');
      return generated;
    } catch (err) {
      setPlannerError(
        err?.message || 'Could not generate itinerary. Please retry.'
      );
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [formState]);

  const editSetup = useCallback(() => {
    setPlannerMode('setup');
    setSaveSuccessMessage('');
  }, []);

  const startNewTripSetup = useCallback(
    (cityId) => {
      if (cityId) {
        selectCity(cityId);
      }
      setActiveTrip(null);
      setPlannerMode('setup');
      setPlannerError('');
      setSaveSuccessMessage('');
    },
    [selectCity]
  );

  const reoptimizeActiveDay = useCallback(async () => {
    if (!activeTrip) return;
    const days = activeTrip.days || [];
    const currentDay = days[activeDayIndex];
    if (!currentDay || (currentDay.stops || []).length <= 1) return;

    setIsReoptimizing(true);
    setPlannerError('');
    try {
      const cap = activeTrip.request?.dailyTimeCapHours || 9.0;
      const optimized = await apiReoptimizeDay(
        currentDay.stops || [],
        {
          lat: activeTrip.baseLocation?.lat,
          lng: activeTrip.baseLocation?.lng,
        },
        cap
      );

      setActiveTrip((prev) => {
        if (!prev) return prev;
        const nextDays = (prev.days || []).map((day, idx) =>
          idx === activeDayIndex ? { ...day, ...optimized } : day
        );
        const summary = computeItinerarySummary(
          nextDays,
          prev.request?.totalTripBudgetInr ?? prev.summary?.totalTripBudgetInr,
          prev.summary?.inferenceTimeMs
        );
        return {
          ...prev,
          days: nextDays,
          summary,
        };
      });
      setSaveSuccessMessage('');
    } catch (err) {
      setPlannerError(err?.message || 'Unable to re-optimize day route.');
    } finally {
      setIsReoptimizing(false);
    }
  }, [activeTrip, activeDayIndex]);

  const moveStopToDay = useCallback((stopId, fromDayIdx, toDayIdx) => {
    if (fromDayIdx === toDayIdx) return;
    setActiveTrip((prev) => {
      if (!prev) return prev;
      const days = prev.days || [];
      const sourceDay = days[fromDayIdx];
      const targetDay = days[toDayIdx];
      if (!sourceDay || !targetDay) return prev;

      const movingStop = (sourceDay.stops || []).find((s) => s.id === stopId);
      if (!movingStop) return prev;

      const cap = prev.request?.dailyTimeCapHours || 9.0;
      const nextDays = days.map((day, idx) => {
        if (idx === fromDayIdx) {
          const remaining = (day.stops || []).filter((s) => s.id !== stopId);
          return { ...day, ...computeDayMetrics(remaining, cap) };
        }
        if (idx === toDayIdx) {
          const updated = [...(day.stops || []), movingStop];
          return { ...day, ...computeDayMetrics(updated, cap) };
        }
        return day;
      });

      return {
        ...prev,
        days: nextDays,
        summary: computeItinerarySummary(
          nextDays,
          prev.request?.totalTripBudgetInr ?? prev.summary?.totalTripBudgetInr,
          prev.summary?.inferenceTimeMs
        ),
      };
    });
    setSaveSuccessMessage('');
  }, []);

  const removeStopFromDay = useCallback((stopId, dayIdx) => {
    setActiveTrip((prev) => {
      if (!prev) return prev;
      const days = prev.days || [];
      const sourceDay = days[dayIdx];
      if (!sourceDay) return prev;

      const cap = prev.request?.dailyTimeCapHours || 9.0;
      const removedStop = (sourceDay.stops || []).find((s) => s.id === stopId);
      const nextDays = days.map((day, idx) => {
        if (idx !== dayIdx) return day;
        const remaining = (day.stops || []).filter((s) => s.id !== stopId);
        return { ...day, ...computeDayMetrics(remaining, cap) };
      });

      const currentNearby = prev.nearbyCandidates || [];
      const nextNearby =
        removedStop && !currentNearby.some((c) => c.id === removedStop.id)
          ? [removedStop, ...currentNearby]
          : currentNearby;

      return {
        ...prev,
        days: nextDays,
        nearbyCandidates: nextNearby,
        summary: computeItinerarySummary(
          nextDays,
          prev.request?.totalTripBudgetInr ?? prev.summary?.totalTripBudgetInr,
          prev.summary?.inferenceTimeMs
        ),
      };
    });
    setSaveSuccessMessage('');
  }, []);

  const addNearbyStopToDay = useCallback((poi, targetDayIdx) => {
    if (!poi) return;
    setActiveTrip((prev) => {
      if (!prev) return prev;
      const days = prev.days || [];
      if (days.length === 0) return prev;
      const safeIdx = Math.min(Math.max(0, targetDayIdx), days.length - 1);
      const cap = prev.request?.dailyTimeCapHours || 9.0;

      const nextDays = days.map((day, idx) => {
        if (idx !== safeIdx) return day;
        const stops = day.stops || [];
        if (stops.some((s) => s.id === poi.id)) return day;
        return { ...day, ...computeDayMetrics([...stops, poi], cap) };
      });

      const nextNearby = (prev.nearbyCandidates || []).filter(
        (c) => c.id !== poi.id
      );

      return {
        ...prev,
        days: nextDays,
        nearbyCandidates: nextNearby,
        summary: computeItinerarySummary(
          nextDays,
          prev.request?.totalTripBudgetInr ?? prev.summary?.totalTripBudgetInr,
          prev.summary?.inferenceTimeMs
        ),
      };
    });
    setSaveSuccessMessage('');
  }, []);

  const persistActiveTrip = useCallback(async () => {
    if (!activeTrip) return null;
    setIsSaving(true);
    setPlannerError('');
    try {
      const saved = await apiSaveTrip(activeTrip);
      const savedId = saved.savedTripId || saved.tripId;
      setActiveTrip((prev) =>
        prev
          ? {
              ...prev,
              savedTripId: savedId,
              createdAt: saved.createdAt,
            }
          : prev
      );
      setSavedTrips((prev) => {
        const current = prev || [];
        const exists = current.some(
          (t) => (t.savedTripId || t.tripId) === savedId
        );
        return exists
          ? current.map((t) =>
              (t.savedTripId || t.tripId) === savedId ? saved : t
            )
          : [saved, ...current];
      });
      setSaveSuccessMessage('Trip saved to My Trips');
      return saved;
    } catch (err) {
      setPlannerError(err?.message || 'Failed to save trip.');
      return null;
    } finally {
      setIsSaving(false);
    }
  }, [activeTrip]);

  const loadSavedTripIntoPlanner = useCallback((trip) => {
    const hydrated = hydrateSavedTripToItinerary(trip);
    if (!hydrated) return;

    const req = hydrated.request || {};
    const base = hydrated.baseLocation || {};

    setFormState((prev) => ({
      ...prev,
      cityId: hydrated.cityId,
      cityLabel:
        base.label ||
        `${hydrated.cityName}${hydrated.state ? `, ${hydrated.state}` : ''}`,
      startLat: base.lat ?? prev.startLat,
      startLng: base.lng ?? prev.startLng,
      hasCustomPin: Boolean(base.isCustomPin),
      startDate: req.startDate || prev.startDate,
      days: req.tripDays || (hydrated.days || []).length || 2,
      dailyTimeCap: req.dailyTimeCapHours || 9,
      totalBudgetInr:
        req.totalTripBudgetInr === null || req.totalTripBudgetInr === undefined
          ? ''
          : String(req.totalTripBudgetInr),
      prompt: req.prompt || hydrated.promptSnippet || '',
    }));

    setActiveTrip(hydrated);
    setActiveDayIndex(0);
    setMapDayFilter('all');
    setShowNearby(true);
    setDismissedAlertIds([]);
    setSaveSuccessMessage('');
    setPlannerError('');
    setPlannerMode('itinerary');
  }, []);

  const deleteSavedTrip = useCallback(async (id) => {
    setSavedTripsError('');
    try {
      await apiDeleteTrip(id);
      setSavedTrips((prev) =>
        (prev || []).filter((t) => (t.savedTripId || t.tripId || t.id) !== id)
      );
    } catch (err) {
      setSavedTripsError(err?.message || 'Failed to delete trip.');
    }
  }, []);

  const dismissAlert = useCallback((alertId) => {
    setDismissedAlertIds((prev) =>
      prev.includes(alertId) ? prev : [...prev, alertId]
    );
  }, []);

  return (
    <TripContext.Provider
      value={{
        cities,
        citiesLoading,
        formState,
        updateFormField,
        selectCity,
        setCustomStartPin,
        plannerMode,
        setPlannerMode,
        activeTrip,
        activeDayIndex,
        setActiveDayIndex,
        mapDayFilter,
        setMapDayFilter,
        showNearby,
        setShowNearby,
        isGenerating,
        isReoptimizing,
        plannerError,
        setPlannerError,
        dismissedAlertIds,
        dismissAlert,
        generateTrip,
        editSetup,
        startNewTripSetup,
        reoptimizeActiveDay,
        moveStopToDay,
        removeStopFromDay,
        addNearbyStopToDay,
        persistActiveTrip,
        isSaving,
        saveSuccessMessage,
        savedTrips,
        savedTripsLoading,
        savedTripsError,
        loadSavedTripIntoPlanner,
        deleteSavedTrip,
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) {
    throw new Error('useTrip must be used inside a TripProvider');
  }
  return ctx;
}
