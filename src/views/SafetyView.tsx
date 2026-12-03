import React, { useEffect, useState } from 'react';
import { ArrowLeft, Phone, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  addEmergencyContact,
  loadEmergencyContacts,
  removeEmergencyContact,
} from '../services/firestoreDating';
import type { EmergencyContact } from '../types/dating';

interface SafetyViewProps {
  onBack: () => void;
}

export const SafetyView: React.FC<SafetyViewProps> = ({ onBack }) => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('Friend');

  useEffect(() => {
    if (!user) return;
    loadEmergencyContacts(user.id)
      .then(setContacts)
      .catch(() => {});
  }, [user]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !user) return;
    const created = await addEmergencyContact(user.id, { name, phone, relation });
    setContacts((prev) => [...prev, created]);
    setName('');
    setPhone('');
  };

  const handleRemove = async (id: string) => {
    if (!user) return;
    await removeEmergencyContact(user.id, id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
      <div className="flex items-center gap-3 mb-5">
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
          <h1 className="text-xl font-extrabold">Safety Center</h1>
          <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Trusted emergency contacts &amp; dating safety tips
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Emergency Contacts */}
        <div
          className={`rounded-3xl p-5 border space-y-4 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#4ECDC4]" />
            <h2 className="text-base font-extrabold">Trusted Emergency Contacts</h2>
          </div>

          <div className="space-y-2.5">
            {contacts.length === 0 ? (
              <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                No emergency contacts added yet.
              </p>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between ${
                    isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">
                      {c.name}{' '}
                      <span className="text-xs font-normal text-[#6B7194]">({c.relation})</span>
                    </p>
                    <p className="text-xs text-[#6B7194]">{c.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemove(c.id)}
                    className="w-8 h-8 rounded-xl bg-[#FF6B6B]/15 text-[#FF6B6B] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Contact name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <input
              type="tel"
              required
              maxLength={30}
              placeholder="+91 98XXX XXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#4ECDC4] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Contact
            </button>
          </form>
        </div>

        {/* Safety Tips */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#6C63FF]" />
            <h2 className="text-base font-extrabold">First-Date Safety Guidelines</h2>
          </div>
          <ul className={`text-sm space-y-2 ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
            <li>• Keep early conversations inside ASH before sharing personal phone numbers.</li>
            <li>• Always meet in well-lit public places like coffee shops or busy restaurants.</li>
            <li>• Share your date location and time with a trusted friend from your contact list.</li>
            <li>• Arrange your own transportation to and from the meetup.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
