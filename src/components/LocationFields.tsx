import React, { useState } from 'react';
import { Loader2, Navigation } from 'lucide-react';
import {
  findNearestKnownCity,
  getCitiesForState,
  getCountryNames,
  getStatesForCountry,
} from '../data/locations';
import { useTheme } from '../context/ThemeContext';

interface LocationFieldsProps {
  country: string;
  state: string;
  city: string;
  onChange: (next: { country: string; state: string; city: string }) => void;
  allowAny?: boolean;
  allowGeolocation?: boolean;
  required?: boolean;
  compact?: boolean;
}

const OTHER_VALUE = '__other__';

export const LocationFields: React.FC<LocationFieldsProps> = ({
  country,
  state,
  city,
  onChange,
  allowAny = false,
  allowGeolocation = false,
  required = false,
  compact = false,
}) => {
  const { isDark } = useTheme();
  const countries = getCountryNames();
  const states = country ? getStatesForCountry(country) : [];
  const cities = country && state ? getCitiesForState(country, state) : [];

  const isCustomCountry = Boolean(country) && !countries.includes(country);
  const isCustomState = Boolean(state) && !states.includes(state);
  const isCustomCity = Boolean(city) && !cities.includes(city);

  const [manualCountryMode, setManualCountryMode] = useState(isCustomCountry);
  const [manualStateMode, setManualStateMode] = useState(isCustomState);
  const [manualCityMode, setManualCityMode] = useState(isCustomCity);
  const [locating, setLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  const inputClass = `w-full ${compact ? 'px-3 py-2.5 text-xs' : 'px-3.5 py-2.5 text-sm'} rounded-xl border outline-none focus:ring-2 focus:ring-[#6C63FF] ${
    isDark
      ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
  }`;

  const labelClass = 'block text-xs font-bold mb-1 text-[#6B7194]';

  const handleDetectCity = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoNotice('Location services are unavailable in this browser.');
      return;
    }
    setLocating(true);
    setGeoNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestKnownCity(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
        if (!nearest) {
          setGeoNotice('Could not match a nearby city. Please select manually.');
          return;
        }
        setManualCountryMode(false);
        setManualStateMode(false);
        setManualCityMode(false);
        onChange({
          country: nearest.country,
          state: nearest.state,
          city: nearest.city,
        });
        setGeoNotice(
          `Matched nearest city: ${nearest.city}, ${nearest.state}. Exact GPS is never stored.`
        );
      },
      () => {
        setLocating(false);
        setGeoNotice('Location permission declined. Please choose your location manually.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  };

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {allowGeolocation && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={locating}
            onClick={handleDetectCity}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-60 ${
              isDark
                ? 'bg-[#232342] border-[#3A3A5C] text-[#4ECDC4] hover:border-[#4ECDC4]'
                : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF] hover:border-[#6C63FF]'
            }`}
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span>{locating ? 'Detecting city...' : 'Use Nearest City (Optional)'}</span>
          </button>
          {geoNotice && (
            <span className={`text-[11px] ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              {geoNotice}
            </span>
          )}
        </div>
      )}

      {/* Country */}
      <div>
        {!compact && <label className={labelClass}>Country</label>}
        {manualCountryMode && !allowAny ? (
          <div className="flex gap-2">
            <input
              type="text"
              required={required}
              maxLength={80}
              placeholder="Enter country"
              value={country}
              onChange={(e) =>
                onChange({ country: e.target.value, state: '', city: '' })
              }
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => {
                setManualCountryMode(false);
                onChange({ country: '', state: '', city: '' });
              }}
              className="px-2.5 rounded-xl text-xs font-semibold text-[#6C63FF] border border-[#6C63FF]/30 shrink-0 cursor-pointer"
            >
              List
            </button>
          </div>
        ) : (
          <select
            required={required}
            value={isCustomCountry ? OTHER_VALUE : country}
            onChange={(e) => {
              const val = e.target.value;
              if (val === OTHER_VALUE) {
                setManualCountryMode(true);
                setManualStateMode(true);
                setManualCityMode(true);
                onChange({ country: '', state: '', city: '' });
              } else {
                setManualCountryMode(false);
                setManualStateMode(false);
                setManualCityMode(false);
                onChange({ country: val, state: '', city: '' });
              }
            }}
            className={inputClass}
          >
            <option value="">
              {allowAny ? 'All Countries (India & Overseas)' : 'Select Country'}
            </option>
            {countries.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            {!allowAny && <option value={OTHER_VALUE}>Other Country...</option>}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* State / UT / Region */}
        <div>
          {!compact && <label className={labelClass}>State / Union Territory / Region</label>}
          {manualStateMode || (country && states.length === 0) ? (
            <div className="flex gap-1.5">
              <input
                type="text"
                required={required}
                maxLength={80}
                placeholder="Enter state / region"
                value={state}
                onChange={(e) => onChange({ country, state: e.target.value, city: '' })}
                className={inputClass}
              />
              {states.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setManualStateMode(false);
                    onChange({ country, state: '', city: '' });
                  }}
                  className="px-2 rounded-xl text-xs font-semibold text-[#6C63FF] border border-[#6C63FF]/30 shrink-0 cursor-pointer"
                >
                  List
                </button>
              )}
            </div>
          ) : (
            <select
              required={required}
              disabled={!country}
              value={isCustomState ? OTHER_VALUE : state}
              onChange={(e) => {
                const val = e.target.value;
                if (val === OTHER_VALUE) {
                  setManualStateMode(true);
                  setManualCityMode(true);
                  onChange({ country, state: '', city: '' });
                } else {
                  setManualStateMode(false);
                  setManualCityMode(false);
                  onChange({ country, state: val, city: '' });
                }
              }}
              className={`${inputClass} disabled:opacity-55`}
            >
              <option value="">
                {allowAny ? 'All States / Regions' : 'Select State / Region'}
              </option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              {!allowAny && country && <option value={OTHER_VALUE}>Other State / Region...</option>}
            </select>
          )}
        </div>

        {/* City */}
        <div>
          {!compact && <label className={labelClass}>City</label>}
          {manualCityMode || (state && cities.length === 0) ? (
            <div className="flex gap-1.5">
              <input
                type="text"
                required={required}
                maxLength={80}
                placeholder="Enter city"
                value={city}
                onChange={(e) => onChange({ country, state, city: e.target.value })}
                className={inputClass}
              />
              {cities.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setManualCityMode(false);
                    onChange({ country, state, city: '' });
                  }}
                  className="px-2 rounded-xl text-xs font-semibold text-[#6C63FF] border border-[#6C63FF]/30 shrink-0 cursor-pointer"
                >
                  List
                </button>
              )}
            </div>
          ) : (
            <select
              required={required}
              disabled={!state}
              value={isCustomCity ? OTHER_VALUE : city}
              onChange={(e) => {
                const val = e.target.value;
                if (val === OTHER_VALUE) {
                  setManualCityMode(true);
                  onChange({ country, state, city: '' });
                } else {
                  setManualCityMode(false);
                  onChange({ country, state, city: val });
                }
              }}
              className={`${inputClass} disabled:opacity-55`}
            >
              <option value="">{allowAny ? 'All Cities' : 'Select City'}</option>
              {cities.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
              {!allowAny && state && <option value={OTHER_VALUE}>Other City...</option>}
            </select>
          )}
        </div>
      </div>
    </div>
  );
};
