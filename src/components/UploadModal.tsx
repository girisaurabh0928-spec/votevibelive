import { ImagePlus, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { CATEGORY_IDS } from '../data/translations';
import type { TranslationDict } from '../data/translations';
import type { CategoryId, Contestant, EntrySubmissionInput } from '../types';
import { compressImageToDataUrl } from '../utils/storage';
import { validateEntryInput } from '../utils/votingLogic';

interface UploadModalProps {
  isOpen: boolean;
  targetSlot: Contestant | null;
  copy: TranslationDict;
  onClose: () => void;
  onSubmitEntry: (input: EntrySubmissionInput) => void;
}

const SELECTABLE_CATEGORIES = CATEGORY_IDS.filter(
  (c): c is Exclude<CategoryId, 'all'> => c !== 'all',
);

export function UploadModal({
  isOpen,
  targetSlot,
  copy,
  onClose,
  onSubmitEntry,
}: UploadModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<Exclude<CategoryId, 'all'>>('cutest-pets');
  const [bio, setBio] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: boolean; city?: boolean; bio?: boolean }>({});
  const [processingPhoto, setProcessingPhoto] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setCity('');
      setBio('');
      setPhotoDataUrl(null);
      setErrorMsg(null);
      setFieldErrors({});
      setCategory(targetSlot?.category ?? 'cutest-pets');
    }
  }, [isOpen, targetSlot]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setProcessingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch {
      setErrorMsg(copy.uploadModal.validationPhotoSize);
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const payload: EntrySubmissionInput = {
      name: name.trim(),
      city: city.trim(),
      category,
      bio: bio.trim(),
      photoDataUrl,
      slotId: targetSlot?.id,
    };
    const errors = validateEntryInput(payload);
    if (Object.keys(errors).length > 0) {
      setFieldErrors({
        name: Boolean(errors.name),
        city: Boolean(errors.city),
        bio: Boolean(errors.bio),
      });
      if (errors.name) setErrorMsg(copy.uploadModal.validationName);
      else if (errors.city) setErrorMsg(copy.uploadModal.validationCity);
      else if (errors.bio) setErrorMsg(copy.uploadModal.validationBio);
      else setErrorMsg(copy.uploadModal.validationPhotoSize);
      return;
    }
    onSubmitEntry(payload);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-surface relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.votingModal.close}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-semibold text-[#e8c373]">{copy.uploadModal.kicker}</p>
        <h2 id="upload-modal-title" className="mt-1 font-display text-2xl font-bold text-white">
          {copy.uploadModal.title}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {targetSlot ? `#${String(targetSlot.slotNumber).padStart(2, '0')} · ` : ''}
          {copy.uploadModal.subtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="entry-name" className="block text-xs font-medium text-slate-300">
                {copy.uploadModal.nameLabel}
              </label>
              <input
                id="entry-name"
                type="text"
                required
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy.uploadModal.namePlaceholder}
                className={`mt-1.5 w-full rounded-xl border bg-[#060914] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                  fieldErrors.name
                    ? 'border-rose-400/70'
                    : 'border-white/12 focus:border-[#e8c373]/60'
                }`}
              />
            </div>

            <div>
              <label htmlFor="entry-city" className="block text-xs font-medium text-slate-300">
                {copy.uploadModal.cityLabel}
              </label>
              <input
                id="entry-city"
                type="text"
                required
                maxLength={45}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={copy.uploadModal.cityPlaceholder}
                className={`mt-1.5 w-full rounded-xl border bg-[#060914] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                  fieldErrors.city
                    ? 'border-rose-400/70'
                    : 'border-white/12 focus:border-[#e8c373]/60'
                }`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="entry-category" className="block text-xs font-medium text-slate-300">
              {copy.uploadModal.categoryLabel}
            </label>
            <select
              id="entry-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Exclude<CategoryId, 'all'>)}
              className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#060914] px-3.5 py-2.5 text-sm text-white focus:border-[#e8c373]/60 focus:outline-none"
            >
              {SELECTABLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {copy.categories.items[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="entry-bio" className="block text-xs font-medium text-slate-300">
              {copy.uploadModal.bioLabel}
            </label>
            <textarea
              id="entry-bio"
              rows={3}
              required
              maxLength={180}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={copy.uploadModal.bioPlaceholder}
              className={`mt-1.5 w-full rounded-xl border bg-[#060914] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                fieldErrors.bio
                  ? 'border-rose-400/70'
                  : 'border-white/12 focus:border-[#e8c373]/60'
              }`}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300">
              {copy.uploadModal.photoLabel}
            </span>
            <p className="mt-0.5 text-[11px] text-slate-500">{copy.uploadModal.photoHint}</p>
            <div className="mt-2 flex items-center gap-4">
              {photoDataUrl ? (
                <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-white/15">
                  <img
                    src={photoDataUrl}
                    alt="Entry preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}

              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={processingPhoto}
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/[0.12] transition-colors"
              >
                <ImagePlus className="h-4 w-4 text-[#e8c373]" aria-hidden="true" />
                <span>{copy.uploadModal.choosePhoto}</span>
              </button>

              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(null)}
                  className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.uploadModal.removePhoto}</span>
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
              {errorMsg}
            </p>
          )}

          <p className="text-[11px] leading-relaxed text-slate-400">
            {copy.uploadModal.localPreviewNote}
          </p>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/14 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              {copy.uploadModal.cancel}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-[#e8c373] to-[#f4dfa8] px-5 py-2.5 text-sm font-bold text-[#140e04] hover:brightness-105 transition"
            >
              {copy.uploadModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
