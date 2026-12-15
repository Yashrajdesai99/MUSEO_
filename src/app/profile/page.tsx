'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/useAuthStore';
import { TicketStubGenerator } from '@/components/certificate/TicketStubGenerator';
import { MuseumCollectorPassport } from '@/components/collector/MuseumCollectorPassport';
import { useCollectorStore, getCuratorRank } from '@/stores/useCollectorStore';

const MONOGRAM_OPTIONS = [
  { symbol: 'M01', label: 'Archive' },
  { symbol: 'T·R', label: 'Theropod' },
  { symbol: 'R·S', label: 'Stele' },
  { symbol: 'A·M', label: 'Mechanism' },
  { symbol: 'K·P', label: 'Stratum' },
  { symbol: 'C·M', label: 'Cambrian' },
  { symbol: 'J·R', label: 'Jurassic' },
  { symbol: 'H·A', label: 'Antiquity' },
];

export default function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const logout = useAuthStore((s) => s.logout);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('M01');

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { stamps, init } = useCollectorStore();

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setUsername(user.username || '@curator');
      setEmail(user.email || '');
      setAvatar(user.avatar || 'M01');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    const res = await updateProfile({ name, username, email, avatar });
    setIsSaving(false);
    if (res.success) {
      setIsEditing(false);
      setToastMsg('Profile updated');
      setTimeout(() => setToastMsg(null), 3200);
    } else {
      setErrorMsg(res.error || 'Failed to update profile.');
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    await logout();
    router.replace('/login');
  };

  const rank = getCuratorRank(stamps.length).title;

  return (
    <main className="min-h-screen bg-[#0A0A0A] text-[#EDE9E0] pt-28 sm:pt-32 pb-24 px-5 sm:px-8 lg:px-12">
      <div className="max-w-5xl mx-auto">
        <header className="pb-10 border-b border-white/15 mb-10">
          <div className="flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFD400] mb-4">
            <span className="w-1.5 h-1.5 bg-[#FFD400]" />
            <span>Curator Passport · Personal Archive</span>
          </div>
          <h1 className="font-sans text-[clamp(2.4rem,5.6vw,4.8rem)] font-extrabold uppercase tracking-[-0.045em] leading-[0.92] text-[#EDE9E0] mb-3">
            Identity &amp; Pass
          </h1>
          <p className="font-sans text-sm sm:text-base text-[#EDE9E0]/62 max-w-[54ch]">
            Official visitor credentials, stamped discovery records, and shareable admission pass across MUSEO.
          </p>
        </header>

        {/* Identity Row */}
        <section className="bg-[#171717]/40 border border-white/15 p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-16 h-16 border border-[#FFD400] bg-[#0A0A0A] text-[#FFD400] flex items-center justify-center font-mono text-sm font-bold tracking-wider shrink-0">
              {avatar.length <= 3 ? avatar : 'M01'}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] uppercase tracking-[0.18em] mb-1">
                <span className="text-[#EDE9E0]/50">ID: {user?.id || 'USR_MUSEO_01'}</span>
                <span className="bg-[#FFD400] text-[#0A0A0A] px-2 py-0.5 font-bold">{rank}</span>
              </div>
              <h2 className="font-sans text-2xl font-extrabold uppercase tracking-[-0.025em] text-[#EDE9E0] truncate">
                {name || 'Visiting Curator'}
              </h2>
              <p className="font-mono text-[11px] text-[#EDE9E0]/55 truncate">
                {username || '@curator'} · {email || 'guest@museo.archive'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsEditing((v) => !v)}
            className="min-h-[44px] px-5 border border-white/25 text-[#EDE9E0] hover:border-[#FFD400] hover:text-[#FFD400] font-mono text-[11px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer shrink-0"
          >
            {isEditing ? 'Cancel' : 'Edit Profile'}
          </button>
        </section>

        {toastMsg && (
          <div role="status" className="mb-6 p-3.5 border border-[#FFD400] bg-[#0A0A0A] text-[#FFD400] font-mono text-xs uppercase tracking-[0.16em]">
            {toastMsg}
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="mb-6 p-3.5 border border-[#B3261E] bg-[#0A0A0A] text-[#EDE9E0] font-mono text-xs uppercase tracking-[0.14em]">
            {errorMsg}
          </div>
        )}

        {isEditing && (
          <form onSubmit={handleSave} className="bg-[#171717]/40 border border-white/15 p-6 sm:p-8 space-y-6 mb-10">
            <span className="block font-mono text-[10px] uppercase tracking-[0.22em] text-[#FFD400] border-b border-white/12 pb-3">
              Update Curator Record
            </span>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/55 mb-2.5">
                Archive Monogram
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {MONOGRAM_OPTIONS.map((opt) => (
                  <button
                    key={opt.symbol}
                    type="button"
                    onClick={() => setAvatar(opt.symbol)}
                    title={opt.label}
                    className={`h-12 border font-mono text-xs font-bold transition-colors cursor-pointer ${
                      avatar === opt.symbol
                        ? 'border-[#FFD400] bg-[#FFD400] text-[#0A0A0A]'
                        : 'border-white/15 bg-[#0A0A0A] text-[#EDE9E0]/75 hover:border-white/40'
                    }`}
                  >
                    {opt.symbol}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/55 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-[#0A0A0A] text-[#EDE9E0] border border-white/20 text-xs font-mono focus:border-[#FFD400] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/55 mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-[#0A0A0A] text-[#EDE9E0] border border-white/20 text-xs font-mono focus:border-[#FFD400] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#EDE9E0]/55 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-[#0A0A0A] text-[#EDE9E0] border border-white/20 text-xs font-mono focus:border-[#FFD400] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="min-h-[46px] px-7 bg-[#FFD400] text-[#0A0A0A] hover:bg-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="min-h-[46px] px-6 border border-white/25 text-[#EDE9E0] hover:border-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Shareable Ticket Stub */}
        <div className="mb-10">
          <TicketStubGenerator />
        </div>

        {/* Discovery Passport Vault */}
        <div className="mb-12">
          <MuseumCollectorPassport />
        </div>

        {/* Sign Out */}
        <div className="pt-8 border-t border-white/15 flex justify-end">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="min-h-[46px] px-6 border border-white/25 text-[#EDE9E0]/75 hover:border-[#B3261E] hover:bg-[#B3261E] hover:text-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] transition-colors cursor-pointer"
          >
            {isSigningOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </div>
    </main>
  );
}
