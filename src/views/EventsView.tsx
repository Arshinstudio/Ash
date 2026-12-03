import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Calendar, Check, MapPin, Plus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  createSocialEvent,
  loadEvents,
  toggleEventRegistration,
} from '../services/firestoreDating';
import type { SocialEvent } from '../types/dating';

interface EventsViewProps {
  onBack: () => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'singles_mixer', label: 'Singles Mixer' },
  { id: 'speed_dating', label: 'Speed Dating' },
  { id: 'activity', label: 'Group Date' },
  { id: 'networking', label: 'Networking' },
];

export const EventsView: React.FC<EventsViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [events, setEvents] = useState<SocialEvent[]>([]);
  const [registeredIds, setRegisteredIds] = useState<Set<string>>(new Set());
  const [category, setCategory] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const fetchEvents = useCallback(
    async (cat: string) => {
      if (!user) return;
      const res = await loadEvents(user.id, cat);
      setEvents(res.events);
      setRegisteredIds(new Set(res.registeredIds));
    },
    [user]
  );

  useEffect(() => {
    void fetchEvents(category);
  }, [category, fetchEvents]);

  const handleToggleRegister = async (eventId: string) => {
    if (!user) return;
    const res = await toggleEventRegistration(eventId, user.id);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    setRegisteredIds((prev) => {
      const next = new Set(prev);
      if (res.registered) next.add(eventId);
      else next.delete(eventId);
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const created = await createSocialEvent(user, {
      title,
      location,
      description,
      category: category === 'all' ? 'singles_mixer' : (category as SocialEvent['category']),
    });
    setEvents((prev) => [created, ...prev]);
    setRegisteredIds((prev) => new Set(prev).add(created.id));
    setTitle('');
    setLocation('');
    setDescription('');
    setShowCreate(false);
  };

  return (
    <div className="h-full w-full max-w-3xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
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
            <h1 className="text-xl font-extrabold">Local Events &amp; Group Dates</h1>
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              Meet real people in person at curated mixers
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white shadow cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #EC4899 0%, #F43F5E 100%)' }}
        >
          <Plus className="w-4 h-4" />
          <span>Host Event</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
              category === c.id
                ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                : isDark
                  ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#9B9BC0]'
                  : 'bg-white border-[#E8EAF6] text-[#6B7194]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className={`rounded-3xl p-5 border mb-5 space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <h2 className="text-sm font-extrabold">Create a Group Date or Mixer</h2>
          <input
            type="text"
            required
            maxLength={120}
            placeholder="Event title (e.g. Saturday Coffee Walk)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
          <input
            type="text"
            required
            maxLength={150}
            placeholder="Location / Neighborhood"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
          <textarea
            rows={2}
            maxLength={600}
            placeholder="What is the vibe?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl text-white text-sm font-bold cursor-pointer"
            style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
          >
            Publish Event
          </button>
        </form>
      )}

      {events.length === 0 ? (
        <div
          className={`rounded-3xl p-10 text-center border ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <Calendar className="w-10 h-10 mx-auto mb-3 text-[#EC4899]" />
          <h3 className="text-base font-bold mb-1">No community events yet</h3>
          <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Tap &ldquo;Host Event&rdquo; above to organize a meetup in Punjab.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {events.map((ev) => {
            const isJoined = registeredIds.has(ev.id);
            return (
              <div
                key={ev.id}
                className={`rounded-3xl overflow-hidden border shadow-sm ${
                  isDark
                    ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
                    : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                <div className="h-40 relative">
                  <img src={ev.imageUrl} alt={ev.title} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white text-xs font-bold capitalize">
                    {ev.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold">{ev.title}</h3>
                  <p className={`text-sm mt-1 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    {ev.description}
                  </p>

                  <div className="flex flex-wrap gap-4 mt-3 text-xs font-medium text-[#6B7194]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#6C63FF]" />
                      {new Date(ev.startTime).toLocaleDateString(undefined, {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#EC4899]" />
                      {ev.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#4ECDC4]" />
                      {ev.attendeeIds.length}/{ev.maxAttendees} going
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-[#9CA3C0]">Hosted by {ev.hostName}</span>
                    <button
                      type="button"
                      onClick={() => void handleToggleRegister(ev.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                        isJoined
                          ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30'
                          : 'text-white shadow'
                      }`}
                      style={
                        !isJoined
                          ? { background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }
                          : undefined
                      }
                    >
                      {isJoined && <Check className="w-3.5 h-3.5" />}
                      <span>{isJoined ? 'Registered' : 'RSVP Now'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
