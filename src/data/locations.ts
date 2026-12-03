export interface CityEntry {
  name: string;
  lat: number;
  lng: number;
}

export interface StateEntry {
  name: string;
  cities: CityEntry[];
}

export interface CountryEntry {
  name: string;
  states: StateEntry[];
}

// Coarse city-center coordinates only (used strictly for approximate city-to-city distance).
// Residential addresses, street locations, pincodes, and GPS are never collected or exposed.
export const LOCATION_DIRECTORY: CountryEntry[] = [
  {
    name: 'India',
    states: [
      {
        name: 'Andhra Pradesh',
        cities: [
          { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185 },
          { name: 'Vijayawada', lat: 16.5062, lng: 80.648 },
          { name: 'Guntur', lat: 16.3067, lng: 80.4365 },
          { name: 'Tirupati', lat: 13.6288, lng: 79.4192 },
          { name: 'Nellore', lat: 14.4426, lng: 79.9865 },
        ],
      },
      {
        name: 'Arunachal Pradesh',
        cities: [
          { name: 'Itanagar', lat: 27.0844, lng: 93.6053 },
          { name: 'Naharlagun', lat: 27.1045, lng: 93.6952 },
          { name: 'Pasighat', lat: 28.066, lng: 95.3263 },
        ],
      },
      {
        name: 'Assam',
        cities: [
          { name: 'Guwahati', lat: 26.1445, lng: 91.7362 },
          { name: 'Silchar', lat: 24.8333, lng: 92.7789 },
          { name: 'Dibrugarh', lat: 27.4728, lng: 94.912 },
          { name: 'Jorhat', lat: 26.7509, lng: 94.2037 },
        ],
      },
      {
        name: 'Bihar',
        cities: [
          { name: 'Patna', lat: 25.5941, lng: 85.1376 },
          { name: 'Gaya', lat: 24.7914, lng: 85.0002 },
          { name: 'Bhagalpur', lat: 25.2425, lng: 86.9842 },
          { name: 'Muzaffarpur', lat: 26.1209, lng: 85.3647 },
        ],
      },
      {
        name: 'Chandigarh',
        cities: [{ name: 'Chandigarh', lat: 30.7333, lng: 76.7794 }],
      },
      {
        name: 'Chhattisgarh',
        cities: [
          { name: 'Raipur', lat: 21.2514, lng: 81.6296 },
          { name: 'Bhilai', lat: 21.1938, lng: 81.3509 },
          { name: 'Bilaspur', lat: 22.0797, lng: 82.1409 },
        ],
      },
      {
        name: 'Delhi (NCT)',
        cities: [
          { name: 'New Delhi', lat: 28.6139, lng: 77.209 },
          { name: 'Delhi', lat: 28.7041, lng: 77.1025 },
        ],
      },
      {
        name: 'Goa',
        cities: [
          { name: 'Panaji', lat: 15.4909, lng: 73.8278 },
          { name: 'Margao', lat: 15.2832, lng: 73.9862 },
          { name: 'Vasco da Gama', lat: 15.3982, lng: 73.8113 },
        ],
      },
      {
        name: 'Gujarat',
        cities: [
          { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714 },
          { name: 'Surat', lat: 21.1702, lng: 72.8311 },
          { name: 'Vadodara', lat: 22.3072, lng: 73.1812 },
          { name: 'Rajkot', lat: 22.3039, lng: 70.8022 },
          { name: 'Gandhinagar', lat: 23.2156, lng: 72.6369 },
        ],
      },
      {
        name: 'Haryana',
        cities: [
          { name: 'Gurugram', lat: 28.4595, lng: 77.0266 },
          { name: 'Faridabad', lat: 28.4089, lng: 77.3178 },
          { name: 'Panchkula', lat: 30.6942, lng: 76.8606 },
          { name: 'Ambala', lat: 30.3752, lng: 76.7821 },
          { name: 'Karnal', lat: 29.6857, lng: 76.9905 },
          { name: 'Hisar', lat: 29.1492, lng: 75.7217 },
        ],
      },
      {
        name: 'Himachal Pradesh',
        cities: [
          { name: 'Shimla', lat: 31.1048, lng: 77.1734 },
          { name: 'Dharamshala', lat: 32.219, lng: 76.3234 },
          { name: 'Manali', lat: 32.2432, lng: 77.1892 },
          { name: 'Solan', lat: 30.9045, lng: 77.0967 },
        ],
      },
      {
        name: 'Jammu & Kashmir',
        cities: [
          { name: 'Srinagar', lat: 34.0837, lng: 74.7973 },
          { name: 'Jammu', lat: 32.7266, lng: 74.857 },
        ],
      },
      {
        name: 'Jharkhand',
        cities: [
          { name: 'Ranchi', lat: 23.3441, lng: 85.3096 },
          { name: 'Jamshedpur', lat: 22.8046, lng: 86.2029 },
          { name: 'Dhanbad', lat: 23.7957, lng: 86.4304 },
        ],
      },
      {
        name: 'Karnataka',
        cities: [
          { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
          { name: 'Mysuru', lat: 12.2958, lng: 76.6394 },
          { name: 'Mangaluru', lat: 12.9141, lng: 74.856 },
          { name: 'Hubballi', lat: 15.3647, lng: 75.124 },
        ],
      },
      {
        name: 'Kerala',
        cities: [
          { name: 'Kochi', lat: 9.9312, lng: 76.2673 },
          { name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366 },
          { name: 'Kozhikode', lat: 11.2588, lng: 75.7804 },
          { name: 'Thrissur', lat: 10.5276, lng: 76.2144 },
        ],
      },
      {
        name: 'Ladakh',
        cities: [{ name: 'Leh', lat: 34.1526, lng: 77.5771 }],
      },
      {
        name: 'Madhya Pradesh',
        cities: [
          { name: 'Indore', lat: 22.7196, lng: 75.8577 },
          { name: 'Bhopal', lat: 23.2599, lng: 77.4126 },
          { name: 'Jabalpur', lat: 23.1815, lng: 79.9864 },
          { name: 'Gwalior', lat: 26.2183, lng: 78.1828 },
        ],
      },
      {
        name: 'Maharashtra',
        cities: [
          { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
          { name: 'Pune', lat: 18.5204, lng: 73.8567 },
          { name: 'Nagpur', lat: 21.1458, lng: 79.0882 },
          { name: 'Nashik', lat: 19.9975, lng: 73.7898 },
          { name: 'Thane', lat: 19.2183, lng: 72.9781 },
        ],
      },
      {
        name: 'Manipur',
        cities: [{ name: 'Imphal', lat: 24.817, lng: 93.9368 }],
      },
      {
        name: 'Meghalaya',
        cities: [{ name: 'Shillong', lat: 25.5788, lng: 91.8933 }],
      },
      {
        name: 'Mizoram',
        cities: [{ name: 'Aizawl', lat: 23.7271, lng: 92.7176 }],
      },
      {
        name: 'Nagaland',
        cities: [
          { name: 'Kohima', lat: 25.6751, lng: 94.1086 },
          { name: 'Dimapur', lat: 25.9091, lng: 93.7266 },
        ],
      },
      {
        name: 'Odisha',
        cities: [
          { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245 },
          { name: 'Cuttack', lat: 20.4625, lng: 85.883 },
          { name: 'Rourkela', lat: 22.2604, lng: 84.8536 },
        ],
      },
      {
        name: 'Puducherry',
        cities: [{ name: 'Puducherry', lat: 11.9416, lng: 79.8083 }],
      },
      {
        name: 'Punjab',
        cities: [
          { name: 'Mohali', lat: 30.7046, lng: 76.7179 },
          { name: 'Ludhiana', lat: 30.901, lng: 75.8573 },
          { name: 'Amritsar', lat: 31.634, lng: 74.8723 },
          { name: 'Jalandhar', lat: 31.326, lng: 75.5762 },
          { name: 'Patiala', lat: 30.3398, lng: 76.3869 },
          { name: 'Bathinda', lat: 30.211, lng: 74.9455 },
        ],
      },
      {
        name: 'Rajasthan',
        cities: [
          { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
          { name: 'Udaipur', lat: 24.5854, lng: 73.7125 },
          { name: 'Jodhpur', lat: 26.2389, lng: 73.0243 },
          { name: 'Kota', lat: 25.2138, lng: 75.8648 },
        ],
      },
      {
        name: 'Sikkim',
        cities: [{ name: 'Gangtok', lat: 27.3389, lng: 88.6065 }],
      },
      {
        name: 'Tamil Nadu',
        cities: [
          { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
          { name: 'Coimbatore', lat: 11.0168, lng: 76.9558 },
          { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
          { name: 'Tiruchirappalli', lat: 10.7905, lng: 78.7047 },
        ],
      },
      {
        name: 'Telangana',
        cities: [
          { name: 'Hyderabad', lat: 17.385, lng: 78.4867 },
          { name: 'Warangal', lat: 17.9689, lng: 79.5941 },
          { name: 'Nizamabad', lat: 18.6725, lng: 78.0941 },
        ],
      },
      {
        name: 'Tripura',
        cities: [{ name: 'Agartala', lat: 23.8315, lng: 91.2868 }],
      },
      {
        name: 'Uttar Pradesh',
        cities: [
          { name: 'Lucknow', lat: 26.8467, lng: 80.9462 },
          { name: 'Noida', lat: 28.5355, lng: 77.391 },
          { name: 'Ghaziabad', lat: 28.6692, lng: 77.4538 },
          { name: 'Kanpur', lat: 26.4499, lng: 80.3319 },
          { name: 'Varanasi', lat: 25.3176, lng: 82.9739 },
          { name: 'Agra', lat: 27.1767, lng: 78.0081 },
          { name: 'Prayagraj', lat: 25.4358, lng: 81.8463 },
        ],
      },
      {
        name: 'Uttarakhand',
        cities: [
          { name: 'Dehradun', lat: 30.3165, lng: 78.0322 },
          { name: 'Haridwar', lat: 29.9457, lng: 78.1642 },
          { name: 'Haldwani', lat: 29.2183, lng: 79.513 },
          { name: 'Rishikesh', lat: 30.0869, lng: 78.2676 },
        ],
      },
      {
        name: 'West Bengal',
        cities: [
          { name: 'Kolkata', lat: 22.5726, lng: 88.3639 },
          { name: 'Siliguri', lat: 26.7271, lng: 88.3953 },
          { name: 'Howrah', lat: 22.5958, lng: 88.2636 },
          { name: 'Durgapur', lat: 23.5204, lng: 87.3119 },
        ],
      },
      {
        name: 'Andaman & Nicobar Islands',
        cities: [{ name: 'Port Blair', lat: 11.6234, lng: 92.7265 }],
      },
      {
        name: 'Dadra & Nagar Haveli and Daman & Diu',
        cities: [
          { name: 'Silvassa', lat: 20.2766, lng: 73.0169 },
          { name: 'Daman', lat: 20.3974, lng: 72.8328 },
        ],
      },
      {
        name: 'Lakshadweep',
        cities: [{ name: 'Kavaratti', lat: 10.5593, lng: 72.6358 }],
      },
    ],
  },
  {
    name: 'United States',
    states: [
      {
        name: 'California',
        cities: [
          { name: 'San Francisco', lat: 37.7749, lng: -122.4194 },
          { name: 'San Jose', lat: 37.3382, lng: -121.8863 },
          { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
        ],
      },
      {
        name: 'New York',
        cities: [{ name: 'New York City', lat: 40.7128, lng: -74.006 }],
      },
      {
        name: 'New Jersey',
        cities: [
          { name: 'Jersey City', lat: 40.7178, lng: -74.0431 },
          { name: 'Edison', lat: 40.5187, lng: -74.4121 },
        ],
      },
      {
        name: 'Texas',
        cities: [
          { name: 'Dallas', lat: 32.7767, lng: -96.797 },
          { name: 'Houston', lat: 29.7604, lng: -95.3698 },
          { name: 'Austin', lat: 30.2672, lng: -97.7431 },
        ],
      },
      {
        name: 'Washington',
        cities: [{ name: 'Seattle', lat: 47.6062, lng: -122.3321 }],
      },
      {
        name: 'Illinois',
        cities: [{ name: 'Chicago', lat: 41.8781, lng: -87.6298 }],
      },
    ],
  },
  {
    name: 'Canada',
    states: [
      {
        name: 'Ontario',
        cities: [
          { name: 'Toronto', lat: 43.6532, lng: -79.3832 },
          { name: 'Brampton', lat: 43.7315, lng: -79.7624 },
          { name: 'Mississauga', lat: 43.589, lng: -79.6441 },
          { name: 'Ottawa', lat: 45.4215, lng: -75.6972 },
        ],
      },
      {
        name: 'British Columbia',
        cities: [
          { name: 'Vancouver', lat: 49.2827, lng: -123.1207 },
          { name: 'Surrey', lat: 49.1913, lng: -122.849 },
        ],
      },
      {
        name: 'Alberta',
        cities: [
          { name: 'Calgary', lat: 51.0447, lng: -114.0719 },
          { name: 'Edmonton', lat: 53.5461, lng: -113.4938 },
        ],
      },
    ],
  },
  {
    name: 'United Kingdom',
    states: [
      {
        name: 'England',
        cities: [
          { name: 'London', lat: 51.5072, lng: -0.1276 },
          { name: 'Birmingham', lat: 52.4862, lng: -1.8904 },
          { name: 'Manchester', lat: 53.4808, lng: -2.2426 },
        ],
      },
      {
        name: 'Scotland',
        cities: [
          { name: 'Edinburgh', lat: 55.9533, lng: -3.1883 },
          { name: 'Glasgow', lat: 55.8642, lng: -4.2518 },
        ],
      },
    ],
  },
  {
    name: 'Australia',
    states: [
      {
        name: 'New South Wales',
        cities: [{ name: 'Sydney', lat: -33.8688, lng: 151.2093 }],
      },
      {
        name: 'Victoria',
        cities: [{ name: 'Melbourne', lat: -37.8136, lng: 144.9631 }],
      },
      {
        name: 'Queensland',
        cities: [{ name: 'Brisbane', lat: -27.4705, lng: 153.026 }],
      },
      {
        name: 'Western Australia',
        cities: [{ name: 'Perth', lat: -31.9505, lng: 115.8605 }],
      },
    ],
  },
  {
    name: 'United Arab Emirates',
    states: [
      {
        name: 'Dubai',
        cities: [{ name: 'Dubai', lat: 25.2048, lng: 55.2708 }],
      },
      {
        name: 'Abu Dhabi',
        cities: [{ name: 'Abu Dhabi', lat: 24.4539, lng: 54.3773 }],
      },
      {
        name: 'Sharjah',
        cities: [{ name: 'Sharjah', lat: 25.3463, lng: 55.4209 }],
      },
    ],
  },
  {
    name: 'Singapore',
    states: [
      {
        name: 'Singapore',
        cities: [{ name: 'Singapore', lat: 1.3521, lng: 103.8198 }],
      },
    ],
  },
  {
    name: 'Germany',
    states: [
      {
        name: 'Berlin',
        cities: [{ name: 'Berlin', lat: 52.52, lng: 13.405 }],
      },
      {
        name: 'Bavaria',
        cities: [{ name: 'Munich', lat: 48.1351, lng: 11.582 }],
      },
      {
        name: 'Hesse',
        cities: [{ name: 'Frankfurt', lat: 50.1109, lng: 8.6821 }],
      },
    ],
  },
  {
    name: 'New Zealand',
    states: [
      {
        name: 'Auckland',
        cities: [{ name: 'Auckland', lat: -36.8485, lng: 174.7633 }],
      },
      {
        name: 'Wellington',
        cities: [{ name: 'Wellington', lat: -41.2865, lng: 174.7762 }],
      },
    ],
  },
];

export const EXPLORE_LOCATION_HUBS = [
  'All Locations',
  'Mumbai',
  'Delhi',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Jaipur',
  'Ahmedabad',
  'Chandigarh',
  'Kochi',
  'Overseas',
];

export function getCountryNames(): string[] {
  return LOCATION_DIRECTORY.map((c) => c.name);
}

export function getStatesForCountry(country: string): string[] {
  const found = LOCATION_DIRECTORY.find(
    (c) => c.name.toLowerCase() === country.trim().toLowerCase()
  );
  return found ? found.states.map((s) => s.name) : [];
}

export function getCitiesForState(country: string, state: string): string[] {
  const foundCountry = LOCATION_DIRECTORY.find(
    (c) => c.name.toLowerCase() === country.trim().toLowerCase()
  );
  if (!foundCountry) return [];
  const foundState = foundCountry.states.find(
    (s) => s.name.toLowerCase() === state.trim().toLowerCase()
  );
  return foundState ? foundState.cities.map((ct) => ct.name) : [];
}

export function formatLocationName(city?: string, state?: string, country?: string): string {
  const parts = [city, state, country].map((p) => (p || '').trim()).filter(Boolean);
  return parts.join(', ');
}

export function getCityCenterCoords(loc: {
  city?: string;
  state?: string;
  country?: string;
}): { lat: number; lng: number } | null {
  const city = (loc.city || '').trim().toLowerCase();
  const state = (loc.state || '').trim().toLowerCase();
  const country = (loc.country || '').trim().toLowerCase();
  if (!city) return null;

  for (const cEntry of LOCATION_DIRECTORY) {
    if (country && cEntry.name.toLowerCase() !== country) continue;
    for (const sEntry of cEntry.states) {
      if (state && sEntry.name.toLowerCase() !== state) continue;
      const matchCity = sEntry.cities.find((ct) => ct.name.toLowerCase() === city);
      if (matchCity) return { lat: matchCity.lat, lng: matchCity.lng };
    }
  }

  // Fallback search by city name across directory when state/country omitted
  for (const cEntry of LOCATION_DIRECTORY) {
    for (const sEntry of cEntry.states) {
      const matchCity = sEntry.cities.find((ct) => ct.name.toLowerCase() === city);
      if (matchCity) return { lat: matchCity.lat, lng: matchCity.lng };
    }
  }
  return null;
}

export function calculateApproxCityDistanceKm(
  locA: { city?: string; state?: string; country?: string },
  locB: { city?: string; state?: string; country?: string }
): number | null {
  const coordsA = getCityCenterCoords(locA);
  const coordsB = getCityCenterCoords(locB);
  if (!coordsA || !coordsB) return null;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(coordsB.lat - coordsA.lat);
  const dLng = toRad(coordsB.lng - coordsA.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(coordsA.lat)) *
      Math.cos(toRad(coordsB.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function findNearestKnownCity(
  lat: number,
  lng: number
): { country: string; state: string; city: string; distanceKm: number } | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  let best: { country: string; state: string; city: string; distanceKm: number } | null = null;

  for (const country of LOCATION_DIRECTORY) {
    for (const state of country.states) {
      for (const city of state.cities) {
        const dLat = toRad(city.lat - lat);
        const dLng = toRad(city.lng - lng);
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos(toRad(lat)) *
            Math.cos(toRad(city.lat)) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
        const dist = Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
        if (!best || dist < best.distanceKm) {
          best = {
            country: country.name,
            state: state.name,
            city: city.name,
            distanceKm: dist,
          };
        }
      }
    }
  }
  return best;
}

