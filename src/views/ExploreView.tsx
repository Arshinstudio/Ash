import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Compass, Heart, MapPin, SlidersHorizontal, Trophy } from 'lucide-react';
import { SmartImage } from '../components/SmartImage';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getDiscoverableProfiles, getTopPicks } from '../services/firestoreDating';
import { EXPLORE_LOCATION_HUBS } from '../data/locations';
import type { RelationshipIntention, UserProfile } from '../types/dating';

interface ExploreViewProps {
  mode: 'explore' | 'topPicks';
  onBack: () => void;
  onViewProfile: (profile: UserProfile) => void;
  onQuickLike: (profile: UserProfile) => Promise<void>;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  mode,
  onBack,
  onViewProfile,
  onQuickLike,
}) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'recent' | 'distance' | 'newest'>('recent');
  const [gender, setGender] = useState<'everyone' | 'women' | 'men'>('everyone');
  const [intention, setIntention] = useState<RelationshipIntention>('');
  const [city, setCity] = useState<string>('All Locations');
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user) {
        if (active) {
          setProfiles([]);
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const list =
          mode === 'topPicks'
            ? await getTopPicks(user)
            : await getDiscoverableProfiles(user, {
                sortBy,
                gender,
                intention,
                city,
                country: '',
                state: '',
                maxDistance: 20000,
              });
        if (active) setProfiles(list);
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user, mode, sortBy, gender, intention, city]);

  return (
    <div className="flex flex-col h-full w-full max-w-3xl mx-auto px-4 pt-4 pb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border cursor-pointer ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white'
                : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              {mode === 'topPicks' ? (
                <Trophy className="w-5 h-5 text-[#F59E0B]" />
              ) : (
                <Compass className="w-5 h-5 text-[#4ECDC4]" />
              )}
              <h1 className="text-xl font-extrabold">
                {mode === 'topPicks' ? 'Top Picks' : 'Explore'}
              </h1>
            </div>
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              {mode === 'topPicks'
                ? 'Standout profiles across India & the global community'
                : 'Browse genuine profiles by city, intention, and distance'}
            </p>
          </div>
        </div>
      </div>

      {mode === 'explore' && (
        <div className="space-y-2.5 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#6C63FF] mr-1" />
            {(['recent', 'distance', 'newest'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSortBy(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer border transition ${
                  sortBy === s
                    ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                    : isDark
                      ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#9B9BC0]'
                      : 'bg-white border-[#E8EAF6] text-[#6B7194]'
                }`}
              >
                {s === 'recent' ? 'Active Now' : s === 'distance' ? 'Closest' : 'Newest'}
              </button>
            ))}

            <select
              value={intention}
              onChange={(e) => setIntention(e.target.value as RelationshipIntention)}
              className={`ml-auto px-3 py-1.5 rounded-xl text-xs font-bold border outline-none ${
                isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white'
                  : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
              }`}
            >
              <option value="">Any Intention</option>
              <option value="long-term">Long-term</option>
              <option value="serious">Serious</option>
              <option value="marriage">Marriage</option>
              <option value="casual">Casual</option>
              <option value="friends">Friends</option>
            </select>

            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'everyone' | 'women' | 'men')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border outline-none ${
                isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white'
                  : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
              }`}
            >
              <option value="everyone">Everyone</option>
              <option value="women">Women</option>
              <option value="men">Men</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {EXPLORE_LOCATION_HUBS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCity(c)}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition ${
                  city === c
                    ? 'bg-[#4ECDC4] text-white border-[#4ECDC4]'
                    : isDark
                      ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#9B9BC0]'
                      : 'bg-white border-[#E8EAF6] text-[#6B7194]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className={`h-64 rounded-2xl animate-pulse ${
                  isDark ? 'bg-[#1A1A2E]' : 'bg-[#E8EAF6]'
                }`}
              />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div
            className={`rounded-3xl p-10 text-center border ${
              isDark
                ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
            }`}
          >
            <Compass className="w-10 h-10 mx-auto mb-3 text-[#4ECDC4]" />
            <h3 className="text-base font-bold mb-1">No profiles match these filters yet</h3>
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              Check back soon or try selecting All Locations.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {profiles.map((p) => {
              const liked = likedIds.has(p.id);
              return (
                <div
                  key={p.id}
                  className="relative h-64 rounded-2xl overflow-hidden shadow-md group bg-[#1A1A2E]"
                >
                  <SmartImage
                    src={p.photoURL}
                    alt={p.name}
                    onClick={() => onViewProfile(p)}
                    className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition duration-300"
                  />
                  <div
                    onClick={() => onViewProfile(p)}
                    className="absolute inset-0 cursor-pointer"
                    style={{
                      background:
                        'linear-gradient(180deg, transparent 40%, rgba(13,13,26,0.9) 100%)',
                    }}
                  />
                  <div className="absolute bottom-3 left-3 right-3 text-white pointer-events-none">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-base">
                        {p.name}, {p.age}
                      </span>
                      {p.isVerified && (
                        <span className="w-4 h-4 rounded-full bg-[#4ECDC4] flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-white/80">
                      <MapPin className="w-3 h-3 text-[#4ECDC4]" />
                      <span className="truncate">
                        {p.locationName || 'India'}
                        {p.distance === 0
                          ? ' • Same city'
                          : typeof p.distance === 'number'
                            ? ` • ~${p.distance} km away`
                            : ''}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={liked}
                    onClick={async () => {
                      setLikedIds((prev) => new Set(prev).add(p.id));
                      await onQuickLike(p);
                    }}
                    className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full flex items-center justify-center shadow-lg transition cursor-pointer ${
                      liked
                        ? 'bg-[#4ECDC4] text-white'
                        : 'bg-white/90 text-[#F43F5E] hover:scale-110'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
