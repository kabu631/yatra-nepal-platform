'use client';

import { useState } from 'react';
import { useNationality } from '@/context/nationality';

// Countries grouped by region — covering Nepal's major tourist source markets
const COUNTRY_GROUPS = [
  {
    group: 'South Asia',
    countries: ['India', 'Bangladesh', 'Sri Lanka', 'Pakistan', 'Bhutan', 'Maldives', 'Afghanistan'],
  },
  {
    group: 'East Asia',
    countries: ['China', 'Japan', 'South Korea', 'Taiwan', 'Hong Kong'],
  },
  {
    group: 'Southeast Asia',
    countries: ['Thailand', 'Malaysia', 'Vietnam', 'Indonesia', 'Singapore', 'Philippines', 'Myanmar', 'Cambodia'],
  },
  {
    group: 'Europe',
    countries: [
      'United Kingdom', 'Germany', 'France', 'Netherlands', 'Switzerland', 'Austria',
      'Spain', 'Italy', 'Poland', 'Czech Republic', 'Belgium', 'Sweden', 'Norway',
      'Denmark', 'Finland', 'Russia', 'Portugal', 'Greece', 'Hungary', 'Romania', 'Ukraine',
    ],
  },
  {
    group: 'North America',
    countries: ['United States', 'Canada', 'Mexico'],
  },
  {
    group: 'South America',
    countries: ['Brazil', 'Argentina', 'Colombia', 'Chile', 'Peru'],
  },
  {
    group: 'Oceania',
    countries: ['Australia', 'New Zealand'],
  },
  {
    group: 'Middle East',
    countries: ['Israel', 'United Arab Emirates', 'Saudi Arabia', 'Turkey', 'Iran', 'Jordan', 'Kuwait', 'Qatar'],
  },
  {
    group: 'Africa',
    countries: ['South Africa', 'Egypt', 'Kenya', 'Morocco', 'Nigeria', 'Ethiopia'],
  },
];

export default function NationalityModal() {
  const { hydrated, visitorType, setNationality } = useNationality();

  const [step, setStep]               = useState<1 | 2>(1);
  const [country, setCountry]         = useState('');
  const [agreed, setAgreed]           = useState(false);
  const [countryError, setCountryError] = useState('');

  // Show only when no choice has been made
  if (!hydrated || visitorType !== null) return null;

  function chooseNepali() {
    setNationality('nepali');
  }

  function proceedInternational() {
    setStep(2);
  }

  function confirmInternational() {
    if (!country.trim()) {
      setCountryError('Please select your country of nationality.');
      return;
    }
    if (!agreed) {
      setCountryError('Please acknowledge the policy notice to continue.');
      return;
    }
    setNationality('international', country);
  }

  // ── Step 1: choose visitor type ───────────────────────────────────────────
  if (step === 1) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
        <div className="bg-white rounded-none shadow-2xl w-full max-w-md p-8 text-center">
          <div className="w-14 h-14 bg-[#FF5B00] rounded-none mx-auto mb-5 flex items-center justify-center">
            <span className="text-2xl">🏔️</span>
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Welcome to Yatra Nepal</h2>
          <p className="text-sm text-gray-500 mb-8 leading-relaxed">
            Please select your visitor type so we can show you the correct pricing and permit information.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={chooseNepali}
              className="group flex flex-col items-center gap-3 p-6 rounded-none border-2 border-gray-100 hover:border-[#FF5B00] hover:bg-[#FFF4EE] transition-all"
            >
              <span className="text-4xl">🇳🇵</span>
              <div>
                <p className="font-bold text-gray-900 text-sm group-hover:text-[#e05000]">Nepali National</p>
                <p className="text-xs text-gray-400 mt-0.5">Prices in NPR</p>
              </div>
            </button>

            <button
              onClick={proceedInternational}
              className="group flex flex-col items-center gap-3 p-6 rounded-none border-2 border-gray-100 hover:border-blue-500 hover:bg-blue-50 transition-all"
            >
              <span className="text-4xl">🌍</span>
              <div>
                <p className="font-bold text-gray-900 text-sm group-hover:text-blue-700">International Visitor</p>
                <p className="text-xs text-gray-400 mt-0.5">Prices in USD</p>
              </div>
            </button>
          </div>

          <p className="text-[11px] text-gray-400 mt-6">
            You can change this anytime from the top of any page.
          </p>
        </div>
      </div>
    );
  }

  // ── Step 2: country selection + policy notice ─────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 py-6 overflow-y-auto">
      <div className="bg-white rounded-none shadow-2xl w-full max-w-lg my-auto">

        {/* Header */}
        <div className="p-6 pb-0">
          <button
            onClick={() => setStep(1)}
            className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1 mb-4 transition-colors"
          >
            ← Back
          </button>
          <div className="flex items-center gap-3 mb-1">
            <span className="text-2xl">🌍</span>
            <h2 className="text-xl font-extrabold text-gray-900">International Visitor</h2>
          </div>
          <p className="text-sm text-gray-500 mb-5">Select your nationality to view applicable pricing and permit requirements.</p>
        </div>

        {/* Country selector */}
        <div className="px-6">
          <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
            Your Nationality / Country of Passport
          </label>
          <select
            value={country}
            onChange={(e) => { setCountry(e.target.value); setCountryError(''); }}
            className="w-full px-3.5 py-3 border-2 border-gray-200 rounded-none text-sm text-gray-800 bg-white focus:outline-none focus:border-blue-500 transition-colors"
          >
            <option value="">— Select your country —</option>
            {COUNTRY_GROUPS.map(({ group, countries }) => (
              <optgroup key={group} label={group}>
                {countries.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Other">
              <option value="Other">Other (not listed)</option>
            </optgroup>
          </select>
          {countryError && <p className="text-[#FF5B00] text-xs mt-1.5 font-medium">{countryError}</p>}
        </div>

        {/* Government policy notice */}
        <div className="mx-6 mt-5 bg-amber-50 border border-amber-200 rounded-none p-4">
          <div className="flex items-start gap-2 mb-3">
            <span className="text-lg mt-0.5">⚠️</span>
            <h3 className="text-sm font-extrabold text-amber-900">Important Notice for International Visitors</h3>
          </div>
          <p className="text-xs text-amber-800 leading-relaxed mb-3">
            As per the <strong>Government of Nepal's Security and Tourism Policy</strong>, the following regulations apply to all foreign nationals:
          </p>
          <ul className="space-y-2 text-xs text-amber-800">
            <li className="flex items-start gap-2">
              <span className="text-amber-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Travel Permit Required:</strong> Trekking, mountaineering, and restricted-area visits require valid permits (TIMS Card, National Park Entry, Restricted Area Permits). Permit fees are mandated by the Government of Nepal.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Dual Pricing Policy:</strong> The Government of Nepal sets separate pricing for foreign nationals. All prices for international visitors are displayed in USD. Actual permit costs and park fees may vary by nationality.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Travel Insurance:</strong> Comprehensive travel insurance covering emergency helicopter evacuation, high-altitude medical care, and trip cancellation is strongly recommended and may be mandatory for certain treks.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-600 font-bold shrink-0 mt-0.5">•</span>
              <span><strong>Valid Visa:</strong> A valid Tourist Visa is required. Most nationalities may obtain a visa on arrival at Tribhuvan International Airport, Kathmandu, or via the online portal.</span>
            </li>
          </ul>
          <p className="text-[11px] text-amber-700 mt-3 italic">
            Prices and permit requirements are subject to change per Government of Nepal notifications. Please verify all requirements with the relevant authorities before travel.
          </p>
        </div>

        {/* Acknowledgement */}
        <div className="px-6 mt-4">
          <label className="flex items-start gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => { setAgreed(e.target.checked); setCountryError(''); }}
              className="w-4 h-4 accent-blue-600 mt-0.5 shrink-0 cursor-pointer"
            />
            <span className="text-xs text-gray-600 leading-relaxed group-hover:text-gray-800 transition-colors">
              I have read and understood the above policy notice. I confirm that I hold a valid passport from the selected country and will obtain all required permits and insurance before travel.
            </span>
          </label>
        </div>

        {/* Actions */}
        <div className="p-6 pt-4 flex gap-3">
          <button
            onClick={() => setStep(1)}
            className="flex-none px-4 py-3 rounded-none border-2 border-gray-200 text-sm font-semibold text-gray-600 hover:border-gray-300 transition-colors"
          >
            Back
          </button>
          <button
            onClick={confirmInternational}
            className="flex-1 py-3 rounded-none bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-colors shadow-sm"
          >
            Confirm & View Prices in USD
          </button>
        </div>
      </div>
    </div>
  );
}
