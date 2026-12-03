import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Camera,
  Check,
  Crown,
  ImagePlus,
  Loader2,
  LogOut,
  Plus,
  Replace,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { LocationFields } from '../components/LocationFields';
import { SmartImage } from '../components/SmartImage';
import {
  deleteUploadedPhotoAsset,
  saveUploadedPhotoAsset,
  updateProfileDetails,
} from '../services/firestoreDating';
import {
  loadMyVerificationRequest,
  submitVerificationRequest,
} from '../services/adminAndSafety';
import { processAndValidatePhotoFile } from '../utils/imageProcessor';
import { calculateProfileCompletion, isSafeImageSource } from '../utils/validation';
import type {
  LifestyleInfo,
  RelationshipIntention,
  VerificationRequest,
} from '../types/dating';

interface ProfileViewProps {
  onOpenPreferences: () => void;
  onOpenEvents: () => void;
  onOpenPremium: () => void;
  onOpenSafety: () => void;
  onOpenAdmin?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onOpenPreferences,
  onOpenEvents,
  onOpenPremium,
  onOpenSafety,
  onOpenAdmin,
}) => {
  const { user, setUser, logout } = useAuth();
  const { isDark } = useTheme();
  const { t } = useLanguage();

  const [name, setName] = useState(user?.name || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [education, setEducation] = useState(user?.education || '');
  const [relationshipIntention, setRelationshipIntention] = useState<RelationshipIntention>(
    user?.relationshipIntention || ''
  );
  const [heightCm, setHeightCm] = useState(user?.heightCm ? String(user.heightCm) : '');
  const [personalityType, setPersonalityType] = useState(user?.personalityType || '');
  const [lifestyle, setLifestyle] = useState<LifestyleInfo>(user?.lifestyle || {});
  const [languages, setLanguages] = useState<string[]>(user?.languages || []);
  const [newLanguage, setNewLanguage] = useState('');
  const [country, setCountry] = useState(user?.country || '');
  const [state, setState] = useState(user?.state || '');
  const [city, setCity] = useState(user?.city || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [photos, setPhotos] = useState<string[]>(
    user?.photos?.length ? user.photos : user?.photoURL ? [user.photoURL] : []
  );
  const [primaryThumbUrl, setPrimaryThumbUrl] = useState(user?.photoURL || '');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [newInterest, setNewInterest] = useState('');

  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<number | 'add' | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [verificationReq, setVerificationReq] = useState<VerificationRequest | null>(null);
  const [verifNote, setVerifNote] = useState('');
  const [verifSelfieDataUrl, setVerifSelfieDataUrl] = useState('');
  const [verifBusy, setVerifBusy] = useState(false);

  const addFileRef = useRef<HTMLInputElement>(null);
  const replaceFileRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdxRef = useRef<number>(0);
  const selfieFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setOccupation(user.occupation || '');
    setEducation(user.education || '');
    setRelationshipIntention(user.relationshipIntention || '');
    setHeightCm(user.heightCm ? String(user.heightCm) : '');
    setPersonalityType(user.personalityType || '');
    setLifestyle(user.lifestyle || {});
    setLanguages(user.languages || []);
    setCountry(user.country || '');
    setState(user.state || '');
    setCity(user.city || '');
    setBio(user.bio || '');
    setPhotos(user.photos?.length ? user.photos : user.photoURL ? [user.photoURL] : []);
    setPrimaryThumbUrl(user.photoURL || '');
    setInterests(user.interests || []);

    loadMyVerificationRequest(user.id)
      .then((req) => setVerificationReq(req))
      .catch(() => {});
  }, [user]);

  if (!user) return null;

  const completion = calculateProfileCompletion({
    ...user,
    name,
    country,
    state,
    city,
    bio,
    occupation,
    education,
    languages,
    relationshipIntention,
    photos,
    photoURL: primaryThumbUrl || photos[0] || user.photoURL,
    interests,
  });

  const persistPhotoList = async (nextPhotos: string[], nextPrimary?: string) => {
    const updated = await updateProfileDetails(user, {
      photos: nextPhotos,
      photoURL: nextPrimary ?? nextPhotos[0] ?? user.photoURL,
    });
    setUser(updated);
  };

  const handleUploadPhoto = async (file: File, replaceIdx?: number) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setUploadingSlot(replaceIdx !== undefined ? replaceIdx : 'add');
    try {
      const processed = await processAndValidatePhotoFile(file);
      const assetRef = await saveUploadedPhotoAsset(user.id, processed);

      let nextPhotos: string[];
      if (replaceIdx !== undefined && replaceIdx >= 0 && replaceIdx < photos.length) {
        const oldRef = photos[replaceIdx];
        nextPhotos = photos.map((p, idx) => (idx === replaceIdx ? assetRef : p));
        if (oldRef?.startsWith('asset:')) {
          await deleteUploadedPhotoAsset(oldRef);
        }
      } else {
        if (photos.length >= 6) {
          throw new Error('Maximum of 6 profile photos allowed.');
        }
        nextPhotos = [...photos, assetRef];
      }

      const nextPrimary =
        replaceIdx === 0 || photos.length === 0 ? processed.thumbnailDataUrl : nextPhotos[0];
      setPhotos(nextPhotos);
      if (replaceIdx === 0 || photos.length === 0) {
        setPrimaryThumbUrl(processed.thumbnailDataUrl);
      }
      await persistPhotoList(nextPhotos, nextPrimary);
      setStatusMsg('Photo saved!');
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Photo upload failed');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleAddPhotoUrl = async () => {
    const clean = newPhotoUrl.trim();
    if (!clean) return;
    if (!isSafeImageSource(clean)) {
      setErrorMsg('Please enter a valid HTTPS image URL.');
      return;
    }
    if (photos.length >= 6) {
      setErrorMsg('Maximum of 6 photos allowed.');
      return;
    }
    const nextPhotos = [...photos, clean];
    setPhotos(nextPhotos);
    setNewPhotoUrl('');
    try {
      await persistPhotoList(nextPhotos, nextPhotos[0]);
      setStatusMsg('Photo URL added!');
      setTimeout(() => setStatusMsg(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add photo URL');
    }
  };

  const handleMovePhoto = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    setPhotos(next);
    setPrimaryThumbUrl(next[0]);
    try {
      await persistPhotoList(next, next[0]);
      setStatusMsg('Photo order updated!');
      setTimeout(() => setStatusMsg(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not reorder photos');
    }
  };

  const handleDeletePhoto = async (index: number) => {
    if (photos.length <= 1) {
      setErrorMsg('Keep at least 1 profile photo.');
      return;
    }
    const removed = photos[index];
    const next = photos.filter((_, idx) => idx !== index);
    setPhotos(next);
    if (index === 0) {
      setPrimaryThumbUrl(next[0]);
    }
    try {
      await persistPhotoList(next, index === 0 ? next[0] : primaryThumbUrl || next[0]);
      if (removed?.startsWith('asset:')) {
        await deleteUploadedPhotoAsset(removed);
      }
      setStatusMsg('Photo removed');
      setTimeout(() => setStatusMsg(null), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete photo');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const updated = await updateProfileDetails(user, {
        name,
        occupation,
        education,
        languages,
        relationshipIntention,
        heightCm: heightCm ? Number(heightCm) : 0,
        lifestyle,
        personalityType,
        country,
        state,
        city,
        bio,
        photoURL: primaryThumbUrl || photos[0] || user.photoURL,
        photos,
        interests,
      });
      setUser(updated);
      setStatusMsg('Profile updated!');
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectSelfie = async (file: File) => {
    setErrorMsg(null);
    setVerifBusy(true);
    try {
      const processed = await processAndValidatePhotoFile(file);
      setVerifSelfieDataUrl(processed.galleryDataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not process selfie image');
    } finally {
      setVerifBusy(false);
    }
  };

  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifSelfieDataUrl) {
      setErrorMsg('Please select or capture a clear selfie photo first.');
      return;
    }
    setVerifBusy(true);
    setErrorMsg(null);
    try {
      const req = await submitVerificationRequest(user, verifSelfieDataUrl, verifNote);
      setVerificationReq(req);
      setVerifSelfieDataUrl('');
      setVerifNote('');
      setStatusMsg('Verification request submitted for moderator review.');
      setTimeout(() => setStatusMsg(null), 3000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification submission failed');
    } finally {
      setVerifBusy(false);
    }
  };

  const addInterest = () => {
    const clean = newInterest.trim().toLowerCase().slice(0, 40);
    if (!clean || interests.includes(clean) || interests.length >= 15) return;
    setInterests((prev) => [...prev, clean]);
    setNewInterest('');
  };

  const addLanguage = () => {
    const clean = newLanguage.trim().slice(0, 40);
    if (!clean || languages.includes(clean) || languages.length >= 12) return;
    setLanguages((prev) => [...prev, clean]);
    setNewLanguage('');
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
    isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
  }`;

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar space-y-5">
      {/* Header */}
      <div
        className="rounded-3xl p-6 text-white shadow-lg flex items-center gap-4"
        style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
      >
        <div className="relative shrink-0">
          <SmartImage
            src={primaryThumbUrl || photos[0] || user.photoURL}
            alt={user.name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-white/80 shadow-md"
          />
          <button
            type="button"
            onClick={() => {
              replaceTargetIdxRef.current = 0;
              replaceFileRef.current?.click();
            }}
            aria-label="Update primary photo"
            className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#FF6B9D] text-white flex items-center justify-center border-2 border-white shadow cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-extrabold truncate">
              {user.name}, {user.age}
            </h1>
            {user.isVerified ? (
              <span
                title="Verified Photo & Age"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#4ECDC4] text-white text-[10px] font-extrabold"
              >
                <Check className="w-3 h-3 stroke-[3]" />
                VERIFIED
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-bold">
                Self-Declared Age
              </span>
            )}
          </div>
          <p className="text-sm text-white/85 truncate mt-0.5">
            {user.occupation || 'ASH Member'} • {user.locationName || 'India'}
          </p>
          {user.membershipTier !== 'free' && (
            <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#FFD700] text-[#1A1A2E] text-[11px] font-extrabold uppercase">
              <Crown className="w-3 h-3" />
              {user.membershipTier === 'premium' ? 'ASH PREMIUM' : 'ASH PLUS'}
            </span>
          )}
        </div>
      </div>

      {/* Profile Completion Bar */}
      <div
        className={`rounded-3xl p-4 border ${
          isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]' : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        <div className="flex items-center justify-between text-xs font-extrabold mb-2">
          <span>{t('profile.completion')}</span>
          <span className="text-[#4ECDC4]">{completion.percent}%</span>
        </div>
        <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-[#232342]' : 'bg-[#F5F6FF]'}`}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${completion.percent}%`,
              background: 'linear-gradient(90deg, #6C63FF 0%, #4ECDC4 100%)',
            }}
          />
        </div>
        {completion.missing.length > 0 && (
          <p className={`text-[11px] mt-2 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Add next: {completion.missing.slice(0, 3).join(' • ')}
          </p>
        )}
      </div>

      {/* Quick Navigation Grid */}
      <div className={`grid ${user.isAdmin && onOpenAdmin ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'} gap-2.5`}>
        <button
          type="button"
          onClick={onOpenPreferences}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Settings className="w-5 h-5 text-[#6C63FF]" />
          <span className="text-xs font-bold">{t('profile.preferences')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenEvents}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Calendar className="w-5 h-5 text-[#EC4899]" />
          <span className="text-xs font-bold">{t('profile.events')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSafety}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Shield className="w-5 h-5 text-[#4ECDC4]" />
          <span className="text-xs font-bold">{t('profile.safety')}</span>
        </button>

        <button
          type="button"
          onClick={onOpenPremium}
          className="p-3.5 rounded-2xl text-white flex flex-col items-center gap-1.5 shadow cursor-pointer hover:opacity-95"
          style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)' }}
        >
          <Crown className="w-5 h-5" />
          <span className="text-xs font-bold">
            {user.membershipTier !== 'free' ? 'My Plan' : 'ASH Plans'}
          </span>
        </button>

        {user.isAdmin && onOpenAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="p-3.5 rounded-2xl text-white flex flex-col items-center gap-1.5 shadow cursor-pointer hover:opacity-95"
            style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #4ECDC4 100%)' }}
          >
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold">{t('profile.admin')}</span>
          </button>
        )}
      </div>

      {/* 6-Photo Gallery Manager */}
      <div
        className={`rounded-3xl p-5 border space-y-3 ${
          isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]' : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold uppercase tracking-wider">{t('profile.photos')}</h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              Photo #1 is your main profile photo. Reorder, replace, or upload up to 6 photos.
            </p>
          </div>
          <span className="text-xs font-bold text-[#6C63FF]">{photos.length}/6</span>
        </div>

        <input
          ref={addFileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleUploadPhoto(f);
          }}
        />
        <input
          ref={replaceFileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleUploadPhoto(f, replaceTargetIdxRef.current);
          }}
        />

        <div className="grid grid-cols-3 gap-2.5">
          {photos.map((src, idx) => (
            <div
              key={`${src.slice(0, 24)}_${idx}`}
              className={`relative aspect-[3/4] rounded-2xl overflow-hidden border ${
                isDark ? 'border-[#3A3A5C] bg-[#232342]' : 'border-[#E8EAF6] bg-[#F5F6FF]'
              }`}
            >
              <SmartImage src={src} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
              {uploadingSlot === idx && (
                <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              )}
              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#6C63FF] text-white text-[10px] font-bold">
                  Main
                </span>
              )}
              <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1">
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMovePhoto(idx, -1)}
                    title="Move left"
                    className="w-6 h-6 rounded-lg bg-black/60 text-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === photos.length - 1}
                    onClick={() => void handleMovePhoto(idx, 1)}
                    title="Move right"
                    className="w-6 h-6 rounded-lg bg-black/60 text-white flex items-center justify-center disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      replaceTargetIdxRef.current = idx;
                      replaceFileRef.current?.click();
                    }}
                    title="Replace photo"
                    className="w-6 h-6 rounded-lg bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Replace className="w-3 h-3" />
                  </button>
                  {photos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePhoto(idx)}
                      title="Delete photo"
                      className="w-6 h-6 rounded-lg bg-[#FF6B6B]/90 text-white flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {photos.length < 6 && (
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => addFileRef.current?.click()}
              className={`aspect-[3/4] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer ${
                isDark
                  ? 'border-[#3A3A5C] text-[#9B9BC0] hover:border-[#6C63FF] hover:text-white'
                  : 'border-[#E8EAF6] text-[#6B7194] hover:border-[#6C63FF] hover:text-[#6C63FF]'
              }`}
            >
              {uploadingSlot === 'add' ? (
                <Loader2 className="w-6 h-6 animate-spin text-[#6C63FF]" />
              ) : (
                <ImagePlus className="w-6 h-6 text-[#6C63FF]" />
              )}
              <span>{uploadingSlot === 'add' ? 'Uploading...' : 'Upload Photo'}</span>
            </button>
          )}
        </div>

        {photos.length < 6 && (
          <div className="flex gap-2 pt-1">
            <input
              type="url"
              maxLength={500}
              placeholder="Or paste HTTPS photo URL..."
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="button"
              onClick={() => void handleAddPhotoUrl()}
              className="px-3 py-2 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] text-xs font-bold cursor-pointer"
            >
              Add URL
            </button>
          </div>
        )}
      </div>

      {/* Selfie & Age Verification Workflow */}
      <div
        className={`rounded-3xl p-5 border space-y-3 ${
          isDark ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]' : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#4ECDC4]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">
              {t('profile.verification')}
            </h2>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              user.isVerified
                ? 'bg-[#10B981]/15 text-[#10B981]'
                : verificationReq?.status === 'pending'
                  ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  : verificationReq?.status === 'rejected'
                    ? 'bg-[#FF6B6B]/15 text-[#FF6B6B]'
                    : isDark
                      ? 'bg-[#232342] text-[#9B9BC0]'
                      : 'bg-[#F5F6FF] text-[#6B7194]'
            }`}
          >
            {user.isVerified
              ? 'Verified'
              : verificationReq?.status === 'pending'
                ? 'Pending Review'
                : verificationReq?.status === 'rejected'
                  ? 'Rejected — Resubmit'
                  : 'Self-Declared Only'}
          </span>
        </div>

        <p className={`text-xs leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
          {user.isVerified
            ? 'Your photo and adult age (18+) have been reviewed and verified by ASH moderators.'
            : 'Verification badges can only be awarded after moderator review of a live selfie photo matching your profile.'}
        </p>

        {verificationReq?.status === 'rejected' && verificationReq.reviewNotes && (
          <div className="p-3 rounded-xl bg-[#FF6B6B]/10 border border-[#FF6B6B]/30 text-xs text-[#FF6B6B]">
            Moderator note: {verificationReq.reviewNotes}
          </div>
        )}

        {!user.isVerified && verificationReq?.status !== 'pending' && (
          <form onSubmit={handleSubmitVerification} className="space-y-2.5 pt-1">
            <input
              ref={selfieFileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="user"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void handleSelectSelfie(f);
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={verifBusy}
                onClick={() => selfieFileRef.current?.click()}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white'
                    : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                <Camera className="w-4 h-4 text-[#6C63FF]" />
                <span>{verifSelfieDataUrl ? 'Retake Selfie' : 'Upload / Capture Selfie'}</span>
              </button>
              {verifSelfieDataUrl && (
                <img
                  src={verifSelfieDataUrl}
                  alt="Selfie preview"
                  className="w-12 h-12 rounded-xl object-cover border border-[#4ECDC4]"
                />
              )}
            </div>
            <input
              type="text"
              maxLength={250}
              placeholder="Optional note for moderators (e.g. matching profile photo #1)"
              value={verifNote}
              onChange={(e) => setVerifNote(e.target.value)}
              className={inputClass}
            />
            <button
              type="submit"
              disabled={verifBusy || !verifSelfieDataUrl}
              className="w-full py-2.5 rounded-xl bg-[#4ECDC4] text-[#0D0D1A] text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {verifBusy ? 'Submitting...' : 'Submit Verification Request'}
            </button>
          </form>
        )}
      </div>

      {/* Gamification Badge Showcase */}
      {user.badges && user.badges.length > 0 && (
        <div
          className={`rounded-3xl p-5 border ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-[#FFD700]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Badge Showcase</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {user.badges.map((b) => (
              <div
                key={b.id}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ background: b.color }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{b.name}</p>
                  <p className={`text-[11px] truncate ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    {b.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile Editor Form */}
      <form
        onSubmit={handleSave}
        className={`rounded-3xl p-5 border space-y-4 ${
          isDark
            ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
            : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">{t('profile.editProfile')}</h2>
          {statusMsg && <span className="text-xs font-bold text-[#10B981]">{statusMsg}</span>}
          {errorMsg && <span className="text-xs font-bold text-[#FF6B6B]">{errorMsg}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Name</label>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">
              Age ({user.isVerified ? 'Verified' : 'Self-Declared'})
            </label>
            <input
              type="text"
              readOnly
              value={`${user.age} years${user.dateOfBirth ? ` (DOB: ${user.dateOfBirth})` : ''}`}
              className={`${inputClass} opacity-75 cursor-not-allowed`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Occupation</label>
            <input
              type="text"
              maxLength={80}
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Education</label>
            <input
              type="text"
              maxLength={100}
              placeholder="e.g. B.Tech, MBA, Delhi University"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">
              Relationship Intention
            </label>
            <select
              value={relationshipIntention}
              onChange={(e) => setRelationshipIntention(e.target.value as RelationshipIntention)}
              className={inputClass}
            >
              <option value="">Prefer not to say</option>
              <option value="long-term">Long-term partner</option>
              <option value="serious">Serious relationship</option>
              <option value="marriage">Marriage-minded</option>
              <option value="casual">Casual dating</option>
              <option value="friends">New friends</option>
              <option value="figuring-out">Still figuring it out</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">
              Height (cm, optional)
            </label>
            <input
              type="number"
              min={100}
              max={250}
              placeholder="e.g. 172"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <LocationFields
          country={country}
          state={state}
          city={city}
          required
          allowGeolocation
          onChange={(loc) => {
            setCountry(loc.country);
            setState(loc.state);
            setCity(loc.city);
          }}
        />

        <div>
          <label className="block text-xs font-bold mb-1 text-[#6B7194]">Bio</label>
          <textarea
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={inputClass}
          />
        </div>

        {/* Languages */}
        <div>
          <label className="block text-xs font-bold mb-1.5 text-[#6B7194]">Languages</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {languages.map((lang) => (
              <span
                key={lang}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white'
                    : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                {lang}
                <button
                  type="button"
                  onClick={() => setLanguages((prev) => prev.filter((l) => l !== lang))}
                  className="hover:text-[#FF6B6B] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={40}
              placeholder="Add language (e.g. Hindi, Punjabi, English)"
              value={newLanguage}
              onChange={(e) => setNewLanguage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addLanguage();
                }
              }}
              className={`flex-1 px-3.5 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="button"
              onClick={addLanguage}
              className="px-3.5 py-2 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* Lifestyle & Personality (Optional) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold mb-1 text-[#6B7194]">Diet</label>
            <select
              value={lifestyle.diet || ''}
              onChange={(e) => setLifestyle((p) => ({ ...p, diet: e.target.value }))}
              className={inputClass}
            >
              <option value="">Any</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Eggetarian">Eggetarian</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="Vegan">Vegan</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1 text-[#6B7194]">Drinking</label>
            <select
              value={lifestyle.drinking || ''}
              onChange={(e) => setLifestyle((p) => ({ ...p, drinking: e.target.value }))}
              className={inputClass}
            >
              <option value="">Any</option>
              <option value="Never">Never</option>
              <option value="Socially">Socially</option>
              <option value="Often">Often</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1 text-[#6B7194]">Smoking</label>
            <select
              value={lifestyle.smoking || ''}
              onChange={(e) => setLifestyle((p) => ({ ...p, smoking: e.target.value }))}
              className={inputClass}
            >
              <option value="">Any</option>
              <option value="Non-smoker">Non-smoker</option>
              <option value="Occasionally">Occasionally</option>
              <option value="Smoker">Smoker</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold mb-1 text-[#6B7194]">Workout</label>
            <select
              value={lifestyle.workout || ''}
              onChange={(e) => setLifestyle((p) => ({ ...p, workout: e.target.value }))}
              className={inputClass}
            >
              <option value="">Any</option>
              <option value="Daily">Daily</option>
              <option value="Often">Often</option>
              <option value="Sometimes">Sometimes</option>
            </select>
          </div>
          <div className="col-span-2 sm:col-span-2">
            <label className="block text-[11px] font-bold mb-1 text-[#6B7194]">
              Personality Type (optional, e.g. ENFJ)
            </label>
            <input
              type="text"
              maxLength={40}
              placeholder="e.g. ENFP, Introvert, Ambivert"
              value={personalityType}
              onChange={(e) => setPersonalityType(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {/* Interests */}
        <div>
          <label className="block text-xs font-bold mb-1.5 text-[#6B7194]">Interests</label>
          <div className="flex flex-wrap gap-2 mb-2.5">
            {interests.map((tag) => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize border ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white'
                    : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
                }`}
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setInterests((prev) => prev.filter((tItem) => tItem !== tag))}
                  className="hover:text-[#FF6B6B] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={40}
              placeholder="Add an interest (e.g. cricket, trekking)"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addInterest();
                }
              }}
              className={`flex-1 px-3.5 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="button"
              onClick={addInterest}
              className="px-3.5 py-2 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl text-white font-bold shadow-lg cursor-pointer transition hover:opacity-95 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
        >
          {saving ? t('profile.saving') : t('profile.saveProfile')}
        </button>
      </form>

      {/* Sign Out */}
      <button
        type="button"
        onClick={() => void logout()}
        className="w-full py-3.5 rounded-2xl border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 text-[#FF6B6B] font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#FF6B6B]/15 transition"
      >
        <LogOut className="w-4 h-4" />
        <span>{t('profile.logout')}</span>
      </button>
    </div>
  );
};
