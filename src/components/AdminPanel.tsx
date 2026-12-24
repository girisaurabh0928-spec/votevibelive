import {
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  Lock,
  Pencil,
  Plus,
  Settings2,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CATEGORY_IDS } from '../data/translations';
import type { TranslationDict } from '../data/translations';
import type {
  AdNetworkMode,
  AdSlotConfig,
  AppState,
  CategoryId,
  CompetitionSettings,
  Contestant,
  ContestantStatus,
  Language,
} from '../types';
import { compressImageToDataUrl } from '../utils/storage';
import { formatVoteCount, hashPasscode } from '../utils/votingLogic';
import { ContestantArtwork } from './ContestantArtwork';

interface AdminPanelProps {
  isOpen: boolean;
  state: AppState;
  copy: TranslationDict;
  lang: Language;
  demoAutoHidden: boolean;
  realPhotoCount: number;
  onClose: () => void;
  onSetPasscodeHash: (hash: string) => void;
  onUpdateContestant: (id: string, patch: Partial<Contestant>) => void;
  onDeleteContestant: (id: string) => void;
  onClearAllDemo: () => void;
  onOpenUploadNew: () => void;
  onUpdateSettings: (patch: Partial<CompetitionSettings>) => void;
  onUpdateAdSlot: (id: AdSlotConfig['id'], patch: Partial<AdSlotConfig>) => void;
  onClearVoteFlag: (voteId: string) => void;
  onResetLocalData: () => void;
  onNotify: (msg: string) => void;
}

type AdminTab = 'entries' | 'integrity' | 'settings' | 'analytics' | 'ads';

const SELECTABLE_CATEGORIES = CATEGORY_IDS.filter(
  (c): c is Exclude<CategoryId, 'all'> => c !== 'all',
);

export function AdminPanel({
  isOpen,
  state,
  copy,
  lang,
  demoAutoHidden,
  realPhotoCount,
  onClose,
  onSetPasscodeHash,
  onUpdateContestant,
  onDeleteContestant,
  onClearAllDemo,
  onOpenUploadNew,
  onUpdateSettings,
  onUpdateAdSlot,
  onClearVoteFlag,
  onResetLocalData,
  onNotify,
}: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState<AdminTab>('entries');
  const [passInput, setPassInput] = useState('');
  const [passConfirm, setPassConfirm] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    name: string;
    city: string;
    category: Exclude<CategoryId, 'all'>;
    bio: string;
  }>({ name: '', city: '', category: 'cutest-pets', bio: '' });
  const [settingsDraft, setSettingsDraft] = useState<CompetitionSettings>(state.settings);
  const photoUploadRef = useRef<HTMLInputElement | null>(null);
  const [photoTargetId, setPhotoTargetId] = useState<string | null>(null);

  useEffect(() => {
    setSettingsDraft(state.settings);
  }, [state.settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasPasscode = Boolean(state.adminSecurity.passcodeHash);

  const handleSetup = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passInput.trim().length < 6) {
      setAuthError(copy.admin.shortPasscode);
      return;
    }
    if (passInput !== passConfirm) {
      setAuthError(copy.admin.mismatchPasscode);
      return;
    }
    const hash = await hashPasscode(passInput);
    onSetPasscodeHash(hash);
    setPassInput('');
    setPassConfirm('');
    setUnlocked(true);
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const hash = await hashPasscode(passInput);
    if (hash === state.adminSecurity.passcodeHash) {
      setPassInput('');
      setUnlocked(true);
    } else {
      setAuthError(copy.admin.wrongPasscode);
    }
  };

  const beginEdit = (c: Contestant) => {
    setEditingId(c.id);
    setEditDraft({
      name: c.name,
      city: c.city,
      category: c.category,
      bio: c.bio,
    });
  };

  const commitEdit = (id: string) => {
    onUpdateContestant(id, {
      name: editDraft.name.trim() || 'Entry',
      city: editDraft.city.trim() || 'Global',
      category: editDraft.category,
      bio: editDraft.bio.trim(),
      isOpenSlot: false,
    });
    setEditingId(null);
    onNotify(copy.toasts.entryUpdated);
  };

  const handleReplacePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !photoTargetId) return;
    try {
      const url = await compressImageToDataUrl(file);
      onUpdateContestant(photoTargetId, { photoUrl: url, isOpenSlot: false });
      onNotify(copy.toasts.photoUpdated);
    } catch {
      onNotify(copy.uploadModal.validationPhotoSize);
    } finally {
      setPhotoTargetId(null);
      if (photoUploadRef.current) photoUploadRef.current.value = '';
    }
  };

  const totalVotes = state.contestants.reduce((acc, c) => acc + c.votes, 0);
  const totalReferrals = state.contestants.reduce((acc, c) => acc + c.referrals, 0);
  const totalShares = state.contestants.reduce((acc, c) => acc + c.shares, 0);
  const flaggedVotes = state.votes.filter((v) => v.flagged);
  const demoCount = state.contestants.filter((c) => c.isDemo).length;

  const votesByCategory = SELECTABLE_CATEGORIES.map((cat) => ({
    cat,
    votes: state.contestants
      .filter((c) => c.category === cat)
      .reduce((acc, c) => acc + c.votes, 0),
  }));
  const maxCatVotes = Math.max(1, ...votesByCategory.map((x) => x.votes));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-surface relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl">
        {/* Hidden shared file input for photo replacement */}
        <input
          ref={photoUploadRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleReplacePhoto}
          className="hidden"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <h2 id="admin-panel-title" className="font-display text-2xl font-bold text-white">
              {copy.admin.title}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-400">{copy.admin.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {unlocked && (
              <button
                type="button"
                onClick={() => setUnlocked(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/14 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.admin.lock}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.admin.close}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Local preview disclosure */}
        <div className="border-b border-[#e8c373]/20 bg-[#e8c373]/[0.06] px-6 py-2.5 text-xs text-amber-100/90">
          {copy.admin.previewBanner}
        </div>

        {!unlocked ? (
          <div className="mx-auto flex w-full max-w-md flex-col justify-center px-6 py-12">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#e8c373]/40 bg-[#e8c373]/10 text-[#f7dfa3]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>

            {!hasPasscode ? (
              <form onSubmit={handleSetup} className="space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {copy.admin.setupTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-400">{copy.admin.setupBody}</p>
                </div>
                <input
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder={copy.admin.setupPlaceholder}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-white/14 bg-[#060914] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c373]/60 focus:outline-none"
                />
                <input
                  type="password"
                  value={passConfirm}
                  onChange={(e) => setPassConfirm(e.target.value)}
                  placeholder={copy.admin.setupConfirmPlaceholder}
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-white/14 bg-[#060914] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c373]/60 focus:outline-none"
                />
                {authError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-4 py-2.5 text-sm font-bold text-[#140e04] hover:brightness-105"
                >
                  {copy.admin.setupSubmit}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlock} className="space-y-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {copy.admin.unlockTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-400">{copy.admin.unlockBody}</p>
                </div>
                <input
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder={copy.admin.unlockPlaceholder}
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-white/14 bg-[#060914] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#e8c373]/60 focus:outline-none"
                />
                {authError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-4 py-2.5 text-sm font-bold text-[#140e04] hover:brightness-105"
                >
                  {copy.admin.unlockSubmit}
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-6 py-3">
              {(
                [
                  { id: 'entries', label: copy.admin.tabs.entries, icon: Users },
                  { id: 'integrity', label: copy.admin.tabs.integrity, icon: ShieldAlert },
                  { id: 'settings', label: copy.admin.tabs.settings, icon: Settings2 },
                  { id: 'analytics', label: copy.admin.tabs.analytics, icon: BarChart3 },
                  { id: 'ads', label: copy.admin.tabs.ads, icon: LayoutGrid },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    tab === id
                      ? 'bg-[#e8c373] text-[#140e04] font-semibold'
                      : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {tab === 'entries' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm text-slate-300">
                      {state.contestants.length} entries ·{' '}
                      <span className="text-emerald-300 font-medium">{realPhotoCount} real</span> ·{' '}
                      <span className="text-amber-200/90 font-medium">{demoCount} DEMO</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={demoCount === 0}
                        onClick={onClearAllDemo}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-45 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {copy.admin.actions.clearAllDemo} ({demoCount})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenUploadNew();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8c373] px-3.5 py-2 text-xs font-bold text-[#140e04]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{copy.admin.actions.addContestant}</span>
                      </button>
                    </div>
                  </div>

                  {demoAutoHidden && demoCount > 0 && (
                    <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-4 py-2.5 text-xs font-medium text-amber-100">
                      {copy.admin.demoAutoHiddenNote}
                    </div>
                  )}

                  <div className="space-y-3">
                    {state.contestants.map((c) => {
                      const isEditing = editingId === c.id;
                      const statusColors: Record<ContestantStatus, string> = {
                        approved: 'text-emerald-300',
                        pending: 'text-amber-300',
                        rejected: 'text-rose-300',
                        hidden: 'text-slate-400',
                      };

                      return (
                        <div
                          key={c.id}
                          className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"
                        >
                          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/12">
                                <ContestantArtwork
                                  name={c.name}
                                  category={c.category}
                                  photoUrl={c.photoUrl}
                                  slotNumber={c.slotNumber}
                                  isOpenSlot={c.isOpenSlot}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                                  <span>{c.name}</span>
                                  {c.isDemo && (
                                    <span className="font-mono-num text-[11px] text-amber-200/80">
                                      DEMO
                                    </span>
                                  )}
                                  <span className={`text-xs font-normal ${statusColors[c.status]}`}>
                                    {copy.admin.status[c.status]}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-xs text-slate-400">
                                  {copy.categories.items[c.category]} · {c.city} ·{' '}
                                  <span className="font-mono-num">
                                    {formatVoteCount(c.votes, lang)} {copy.categories.votesUnit}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {c.status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateContestant(c.id, { status: 'approved' })}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs text-emerald-200 hover:bg-emerald-500/25"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  {copy.admin.actions.approve}
                                </button>
                              )}
                              {c.status === 'hidden' ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateContestant(c.id, { status: 'approved' })}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.08]"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  {copy.admin.actions.restore}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onUpdateContestant(c.id, { status: 'hidden' })}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.08]"
                                >
                                  <EyeOff className="h-3.5 w-3.5" />
                                  {copy.admin.actions.hide}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setPhotoTargetId(c.id);
                                  photoUploadRef.current?.click();
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.08]"
                              >
                                <ImagePlus className="h-3.5 w-3.5" />
                                {copy.admin.actions.replacePhoto}
                              </button>
                              <button
                                type="button"
                                onClick={() => beginEdit(c)}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/[0.08]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                {copy.admin.actions.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteContestant(c.id);
                                  onNotify(copy.toasts.entryDeleted);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs text-rose-200 hover:bg-rose-500/25"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                {copy.admin.actions.delete}
                              </button>
                            </div>
                          </div>

                          {isEditing && (
                            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-3">
                              <input
                                type="text"
                                value={editDraft.name}
                                onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                                className="rounded-lg border border-white/14 bg-[#060914] px-3 py-2 text-xs text-white"
                              />
                              <input
                                type="text"
                                value={editDraft.city}
                                onChange={(e) => setEditDraft((d) => ({ ...d, city: e.target.value }))}
                                className="rounded-lg border border-white/14 bg-[#060914] px-3 py-2 text-xs text-white"
                              />
                              <select
                                value={editDraft.category}
                                onChange={(e) =>
                                  setEditDraft((d) => ({
                                    ...d,
                                    category: e.target.value as Exclude<CategoryId, 'all'>,
                                  }))
                                }
                                className="rounded-lg border border-white/14 bg-[#060914] px-3 py-2 text-xs text-white"
                              >
                                {SELECTABLE_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {copy.categories.items[cat]}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={editDraft.bio}
                                onChange={(e) => setEditDraft((d) => ({ ...d, bio: e.target.value }))}
                                className="rounded-lg border border-white/14 bg-[#060914] px-3 py-2 text-xs text-white sm:col-span-2"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => commitEdit(c.id)}
                                  className="rounded-lg bg-[#e8c373] px-3 py-2 text-xs font-bold text-[#140e04]"
                                >
                                  {copy.admin.actions.saveChanges}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="rounded-lg border border-white/12 px-3 py-2 text-xs text-slate-300"
                                >
                                  {copy.admin.actions.cancel}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'integrity' && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {copy.admin.integrityFlaggedHeading}
                  </h3>
                  {flaggedVotes.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-slate-400">
                      {copy.admin.integrityEmpty}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {flaggedVotes.map((v) => {
                        const target = state.contestants.find((c) => c.id === v.contestantId);
                        return (
                          <div
                            key={v.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/[0.05] p-4"
                          >
                            <div>
                              <div className="text-sm font-semibold text-white">
                                {target?.name ?? v.contestantId}
                              </div>
                              <div className="mt-0.5 text-xs text-amber-200/90">
                                {v.flagReason} · {new Date(v.timestamp).toLocaleString()}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onClearVoteFlag(v.id);
                                onNotify(copy.toasts.flagCleared);
                              }}
                              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.08]"
                            >
                              {copy.admin.actions.clearFlag}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
                    <h4 className="font-display text-sm font-semibold text-[#f7dfa3]">
                      {copy.admin.firebaseGuideTitle}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {copy.admin.firebaseGuideBody}
                    </p>
                  </div>
                </div>
              )}

              {tab === 'settings' && (
                <form
                  className="space-y-4 max-w-2xl"
                  onSubmit={(e) => {
                    e.preventDefault();
                    onUpdateSettings(settingsDraft);
                    onNotify(copy.admin.settingsSaved);
                  }}
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs text-slate-300">{copy.admin.prizeAmountLabel}</span>
                      <input
                        type="number"
                        min={1}
                        max={100000}
                        value={settingsDraft.prizeAmountUsd}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            prizeAmountUsd: Math.max(1, Number(e.target.value) || 100),
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-300">{copy.admin.seasonLabel}</span>
                      <input
                        type="text"
                        value={settingsDraft.seasonLabel}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, seasonLabel: e.target.value }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-300">{copy.admin.endDateLabel}</span>
                      <input
                        type="datetime-local"
                        value={settingsDraft.endDateIso.slice(0, 16)}
                        onChange={(e) => {
                          const parsed = new Date(e.target.value);
                          if (!Number.isNaN(parsed.getTime())) {
                            setSettingsDraft((s) => ({ ...s, endDateIso: parsed.toISOString() }));
                          }
                        }}
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-slate-300">{copy.admin.cooldownHoursLabel}</span>
                      <input
                        type="number"
                        min={1}
                        max={168}
                        value={settingsDraft.voteCooldownHours}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            voteCooldownHours: Math.max(1, Number(e.target.value) || 24),
                          }))
                        }
                        className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs text-slate-300">{copy.admin.eligibilityLabel}</span>
                    <textarea
                      rows={3}
                      value={settingsDraft.eligibilitySummary}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, eligibilitySummary: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-5 py-2.5 text-sm font-bold text-[#140e04]"
                    >
                      {copy.admin.actions.saveChanges}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetLocalData();
                        onNotify(copy.toasts.localReset);
                      }}
                      className="rounded-xl border border-rose-400/35 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/10"
                    >
                      Reset Local Preview Data
                    </button>
                  </div>
                </form>
              )}

              {tab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {[
                      { label: copy.admin.analyticsVisits, value: state.settings.totalVisits },
                      { label: copy.admin.analyticsVotes, value: totalVotes },
                      { label: copy.admin.analyticsReferrals, value: totalReferrals },
                      { label: copy.admin.analyticsShares, value: totalShares },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                      >
                        <div className="text-xs text-slate-400">{stat.label}</div>
                        <div className="mt-1 font-mono-num text-2xl font-bold text-white">
                          {formatVoteCount(stat.value, lang)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                      <h3 className="font-display text-sm font-semibold text-white">
                        {copy.admin.analyticsTopReferrers}
                      </h3>
                      <ul className="mt-4 space-y-2.5 text-sm">
                        {state.contestants
                          .filter((c) => !c.isOpenSlot)
                          .slice()
                          .sort((a, b) => b.referrals - a.referrals)
                          .slice(0, 6)
                          .map((c) => (
                            <li
                              key={c.id}
                              className="flex items-center justify-between border-b border-white/[0.06] pb-2"
                            >
                              <span className="text-slate-200">{c.name}</span>
                              <span className="font-mono-num text-xs text-[#f7dfa3]">
                                {c.referrals} · {c.shares} shares
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
                      <h3 className="font-display text-sm font-semibold text-white">
                        {copy.admin.analyticsByCategory}
                      </h3>
                      <div className="mt-4 space-y-3">
                        {votesByCategory.map(({ cat, votes }) => (
                          <div key={cat}>
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-300">{copy.categories.items[cat]}</span>
                              <span className="font-mono-num text-white">
                                {formatVoteCount(votes, lang)} {copy.categories.votesUnit}
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#e8c373]"
                                style={{ width: `${Math.max(4, Math.round((votes / maxCatVotes) * 100))}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'ads' && (
                <div className="space-y-4">
                  <p className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs leading-relaxed text-slate-300">
                    {copy.admin.adPolicyNote}
                  </p>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {state.adSlots.map((slot) => (
                      <div
                        key={slot.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.025] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-mono-num text-xs text-[#f7dfa3]">#{slot.id}</div>
                            <div className="text-sm font-medium text-white">
                              {copy.ads.placementNames[slot.id] ?? slot.id}
                            </div>
                          </div>
                          <select
                            aria-label={slot.id}
                            value={slot.network}
                            onChange={(e) => {
                              const network = e.target.value as AdNetworkMode;
                              onUpdateAdSlot(slot.id, {
                                network,
                                enabled: network !== 'disabled',
                              });
                              onNotify(copy.toasts.adUpdated);
                            }}
                            className="rounded-lg border border-white/14 bg-[#060914] px-2.5 py-1.5 text-xs text-white"
                          >
                            <option value="preview">{copy.admin.adModeLabels.preview}</option>
                            <option value="adsense">{copy.admin.adModeLabels.adsense}</option>
                            <option value="adsterra">{copy.admin.adModeLabels.adsterra}</option>
                            <option value="disabled">{copy.admin.adModeLabels.disabled}</option>
                          </select>
                        </div>
                        {(slot.network === 'adsense' || slot.network === 'adsterra') && (
                          <input
                            type="text"
                            value={slot.unitId}
                            onChange={(e) => onUpdateAdSlot(slot.id, { unitId: e.target.value })}
                            placeholder={copy.admin.adUnitPlaceholder}
                            className="w-full rounded-lg border border-white/12 bg-[#060914] px-3 py-1.5 font-mono-num text-xs text-white placeholder:text-slate-500"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
