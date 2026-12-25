import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Calendar,
  ChevronDown,
  LocateFixed,
  Search,
} from 'lucide-react';
import { useTrip } from '../context/TripContext';
import { getSamplePrompts } from '../services/tripApi';

const BUDGET_PRESETS = [
  { label: 'Free', value: '0' },
  { label: 'INR 500', value: '500' },
  { label: 'INR 1,500', value: '1500' },
  { label: 'No Limit', value: '' },
];

export default function TripSetupForm() {
  const {
    cities,
    citiesLoading,
    formState,
    updateFormField,
    selectCity,
    setCustomStartPin,
    generateTrip,
    isGenerating,
    plannerError,
  } = useTrip();

  const [cityQuery, setCityQuery] = useState(formState.cityLabel);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const dropdownRef = useRef(null);

  const samplePrompts = useMemo(() => getSamplePrompts() || [], []);
  const safeCities = useMemo(() => cities || [], [cities]);

  const selectedCity = useMemo(
    () => safeCities.find((c) => c.cityId === formState.cityId),
    [safeCities, formState.cityId]
  );

  const selectedCityDisplayLabel = selectedCity
    ? `${selectedCity.name}, ${selectedCity.state}`
    : formState.cityLabel;

  const displayCityValue = dropdownOpen ? cityQuery : formState.cityLabel;

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredCities = useMemo(() => {
    const q = (cityQuery || '').trim().toLowerCase();
    const currentLabel = (selectedCityDisplayLabel || '').trim().toLowerCase();
    const formLabel = (formState.cityLabel || '').trim().toLowerCase();

    if (!q || q === currentLabel || q === formLabel) {
      return safeCities;
    }

    return safeCities.filter((city) => {
      const fullLabel = `${city.name || ''}, ${city.state || ''}`.toLowerCase();
      return (
        (city.name || '').toLowerCase().includes(q) ||
        (city.state || '').toLowerCase().includes(q) ||
        fullLabel.includes(q)
      );
    });
  }, [safeCities, cityQuery, selectedCityDisplayLabel, formState.cityLabel]);

  const handleSelectCity = (city) => {
    const fullLabel = `${city.name}, ${city.state}`;
    selectCity(city.cityId);
    setCityQuery(fullLabel);
    setDropdownOpen(false);
    setGpsStatus('');
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGpsStatus('Locating your current position...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCustomStartPin(
          latitude,
          longitude,
          `Current Location (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`
        );
        setGpsStatus('Start pin moved to your GPS coordinates.');
      },
      () => {
        setGpsStatus(
          'Location permission denied. Click on the map to set a start pin.'
        );
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const handleAddPromptTag = (phrase) => {
    const current = (formState.prompt || '').trim();
    if (!current) {
      updateFormField('prompt', phrase);
    } else if (!current.toLowerCase().includes(phrase.toLowerCase())) {
      updateFormField('prompt', `${current}, ${phrase}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await generateTrip();
  };

  return (
    <div className="flex flex-col justify-between gap-4 h-full">
      <div className="flex flex-col gap-4">
        {/* Heading */}
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Plan your multi-day trip
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Describe what you want to explore and set your limits.
          </p>
        </div>

        {plannerError && (
          <div
            role="alert"
            className="bg-amber-bg border border-amber-border text-amber-text rounded-control px-3 py-2 font-body text-body-sm"
          >
            {plannerError}
          </div>
        )}

        <form
          id="trip-setup-form"
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
        >
          {/* Base Location Searchable Dropdown + Locate Me */}
          <div className="flex flex-col gap-1" ref={dropdownRef}>
            <label
              htmlFor="base-location"
              className="font-label text-label-lg text-on-surface"
            >
              Base Location
            </label>
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-on-surface-muted absolute left-3 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                id="base-location"
                type="text"
                value={displayCityValue}
                onFocus={() => {
                  setCityQuery(formState.cityLabel);
                  setDropdownOpen(true);
                }}
                onChange={(e) => {
                  setCityQuery(e.target.value);
                  setDropdownOpen(true);
                }}
                placeholder={
                  citiesLoading
                    ? 'Loading cities...'
                    : 'Search city (e.g. Chennai, Kochi)...'
                }
                autoComplete="off"
                className="w-full pl-9 pr-16 py-2 bg-surface border border-border rounded-control font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
              />
              <div className="absolute right-2 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCityQuery(formState.cityLabel);
                    setDropdownOpen((open) => !open);
                  }}
                  aria-label="Toggle city list"
                  className="p-1 rounded-control text-on-surface-muted hover:text-on-surface hover:bg-canvas transition-colors duration-120 ease-out"
                >
                  <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={handleLocateMe}
                  title="Locate Me"
                  aria-label="Locate Me"
                  className="p-1 rounded-control text-on-surface-muted hover:text-primary hover:bg-canvas transition-colors duration-120 ease-out"
                >
                  <LocateFixed className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {dropdownOpen && (
                <ul
                  role="listbox"
                  aria-label="Available cities"
                  className="absolute left-0 right-0 top-full mt-1 z-30 bg-surface border border-border rounded-card shadow-lg max-h-56 overflow-y-auto py-1"
                >
                  {filteredCities.length === 0 ? (
                    <li className="px-3 py-2 font-body text-body-sm text-on-surface-muted">
                      No matching city found.
                    </li>
                  ) : (
                    filteredCities.map((city) => {
                      const fullLabel = `${city.name}, ${city.state}`;
                      const isSelected = city.cityId === formState.cityId;
                      return (
                        <li key={city.cityId}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelectCity(city)}
                            className={`w-full text-left px-3 py-2 flex items-center justify-between font-body text-body-sm transition-colors duration-120 ease-out ${
                              isSelected
                                ? 'bg-primary-container text-on-primary-container font-medium'
                                : 'text-on-surface hover:bg-canvas'
                            }`}
                          >
                            <span>{fullLabel}</span>
                            {isSelected && (
                              <span className="font-label text-label-sm">
                                Selected
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              )}
            </div>
            <p className="font-label text-label-md text-on-surface-muted">
              {gpsStatus ||
                (formState.hasCustomPin
                  ? `Custom start pin set at ${formState.startLat.toFixed(
                      3
                    )}, ${formState.startLng.toFixed(3)} (35 km radius).`
                  : 'Or click anywhere on the map to set an exact start point.')}
            </p>
          </div>

          {/* Two-Column Row: Start Date & Trip Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="start-date"
                className="font-label text-label-lg text-on-surface"
              >
                Start Date
              </label>
              <div className="relative flex items-center">
                <Calendar
                  className="w-4 h-4 text-on-surface-muted absolute left-3 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  id="start-date"
                  type="date"
                  value={formState.startDate}
                  onChange={(e) => updateFormField('startDate', e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-surface border border-border rounded-control font-body text-body-sm text-on-surface tabular-nums focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-label text-label-lg text-on-surface">
                Trip Duration (Days)
              </span>
              <div
                role="radiogroup"
                aria-label="Trip duration in days"
                className="grid grid-cols-5 gap-1 bg-surface border border-border rounded-control p-1"
              >
                {[1, 2, 3, 4, 5].map((dayNum) => {
                  const active = formState.days === dayNum;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => updateFormField('days', dayNum)}
                      className={`py-1.5 rounded-control font-label text-label-md tabular-nums transition-colors duration-120 ease-out ${
                        active
                          ? 'bg-primary text-on-primary font-semibold'
                          : 'text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Daily Time Cap Slider */}
          <div className="bg-surface border border-border rounded-card p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="time-cap-slider"
                className="font-label text-label-lg text-on-surface"
              >
                Daily Time Cap
              </label>
              <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md tabular-nums">
                {formState.dailyTimeCap} h / day
              </span>
            </div>
            <input
              id="time-cap-slider"
              type="range"
              min="2"
              max="14"
              step="1"
              value={formState.dailyTimeCap}
              onChange={(e) =>
                updateFormField('dailyTimeCap', Number(e.target.value))
              }
              className="w-full h-1.5 bg-surface-subtle rounded-full cursor-pointer"
            />
            <div className="flex items-center justify-between text-on-surface-muted">
              <span className="font-label text-label-md tabular-nums">2 h</span>
              <span className="font-label text-label-md tabular-nums">14 h</span>
            </div>
          </div>

          {/* Total Trip Budget Input */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="trip-budget"
              className="font-label text-label-lg text-on-surface"
            >
              Total Trip Budget (Tickets)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-3 font-label text-label-md text-on-surface-muted pointer-events-none">
                INR
              </span>
              <input
                id="trip-budget"
                type="number"
                min="0"
                placeholder="No limit"
                value={formState.totalBudgetInr}
                onChange={(e) => updateFormField('totalBudgetInr', e.target.value)}
                className="w-full pl-12 pr-3 py-2 bg-surface border border-border rounded-control font-body text-body-md text-on-surface tabular-nums placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {BUDGET_PRESETS.map((preset) => {
                const isSelected = formState.totalBudgetInr === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => updateFormField('totalBudgetInr', preset.value)}
                    className={`px-3 py-1 rounded-full border font-label text-label-md tabular-nums transition-colors duration-120 ease-out ${
                      isSelected
                        ? 'bg-primary-container border-deep-teal text-on-primary-container'
                        : 'bg-surface border-border hover:bg-surface-subtle text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interests & Pace Prompt */}
          <div className="flex flex-col gap-2">
            <label
              htmlFor="preference-prompt"
              className="font-label text-label-lg text-on-surface"
            >
              Interests &amp; Pace
            </label>
            <textarea
              id="preference-prompt"
              rows={3}
              value={formState.prompt}
              onChange={(e) => updateFormField('prompt', e.target.value)}
              placeholder="e.g., ancient temples, quiet coastal sunset, art galleries, and botanical gardens..."
              className="w-full p-3 bg-surface border border-border rounded-control font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-deep-teal focus:ring-1 focus:ring-deep-teal resize-none"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {samplePrompts.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => handleAddPromptTag(chip.text)}
                  className="px-3 py-1 rounded-full bg-surface border border-border hover:border-deep-teal text-on-surface-muted hover:text-primary font-label text-label-md transition-colors duration-120 ease-out"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* Primary CTA */}
      <div className="pt-2">
        <button
          type="submit"
          form="trip-setup-form"
          disabled={isGenerating}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-control bg-primary hover:bg-deep-teal-hover disabled:opacity-60 disabled:cursor-not-allowed text-on-primary font-label text-label-lg transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-teal focus-visible:ring-offset-2"
        >
          <ArrowUp className="w-4 h-4" strokeWidth={1.75} />
          <span>
            {isGenerating ? 'Generating Itinerary...' : 'Generate Itinerary'}
          </span>
        </button>
      </div>
    </div>
  );
}
