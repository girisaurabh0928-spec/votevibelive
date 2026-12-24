import { Camera, Crown, ImagePlus, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { TranslationDict } from '../data/translations';
import type { Contestant, EntrySubmissionInput, Language } from '../types';
import { compressImageToDataUrl } from '../utils/storage';
import { formatPrizeLabel, validateEntryInput } from '../utils/votingLogic';

interface UploadModalProps {
  isOpen: boolean;
  targetSlot: Contestant | null;
  copy: TranslationDict;
  lang?: Language;
  prizeAmountUsd?: number;
  onClose: () => void;
  onSubmitEntry: (input: EntrySubmissionInput) => void;
}

export function UploadModal({
  isOpen,
  targetSlot,
  copy,
  lang = 'en',
  prizeAmountUsd = 100,
  onClose,
  onSubmitEntry,
}: UploadModalProps) {
  const prizeLabel = formatPrizeLabel(prizeAmountUsd, lang);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nameError, setNameError] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setPhotoDataUrl(null);
      setErrorMsg(null);
      setNameError(false);
      setPhotoError(false);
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
    setPhotoError(false);
    setProcessingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch {
      setErrorMsg(copy.uploadModal.validationPhotoSize);
      setPhotoError(true);
    } finally {
      setProcessingPhoto(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNameError(false);
    setPhotoError(false);

    const payload: EntrySubmissionInput = {
      name: name.trim(),
      city: 'Global Entry',
      category: 'open-entry',
      bio: 'Open Entry community submission.',
      photoDataUrl,
    };

    const errors = validateEntryInput(payload);
    if (errors.name) {
      setNameError(true);
      setErrorMsg(copy.uploadModal.validationName);
      return;
    }
    if (!photoDataUrl) {
      setPhotoError(true);
      setErrorMsg(copy.uploadModal.validationPhotoRequired);
      return;
    }
    if (errors.photoDataUrl) {
      setPhotoError(true);
      setErrorMsg(copy.uploadModal.validationPhotoSize);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-surface-gold relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label={copy.votingModal.close}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 text-slate-200 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-semibold text-[#e8c373]">{copy.uploadModal.kicker}</p>
        <h2 id="upload-modal-title" className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
          {copy.uploadModal.title}
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">{copy.uploadModal.subtitle}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {/* 1) Name input */}
          <div>
            <label htmlFor="entry-name" className="block text-sm font-medium text-slate-200">
              {copy.uploadModal.nameLabel}
            </label>
            <input
              id="entry-name"
              type="text"
              required
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(false);
              }}
              placeholder={copy.uploadModal.namePlaceholder}
              className={`mt-2 w-full rounded-xl border bg-[#060914] px-4 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none ${
                nameError
                  ? 'border-rose-400/70'
                  : 'border-white/14 focus:border-[#e8c373]/70'
              }`}
            />
          </div>

          {/* 2) Large prominent Photo Upload box with instant preview */}
          <div>
            <span className="block text-sm font-medium text-slate-200">
              {copy.uploadModal.photoLabel}
            </span>
            <input
              ref={fileRef}
              id="entry-photo-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoChange}
              className="sr-only"
            />

            {photoDataUrl ? (
              <div className="mt-2 overflow-hidden rounded-2xl border border-[#e8c373]/40 bg-[#060914]">
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={photoDataUrl}
                    alt="Entry preview"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
                  <button
                    type="button"
                    disabled={processingPhoto}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] transition-colors"
                  >
                    <ImagePlus className="h-4 w-4 text-[#e8c373]" aria-hidden="true" />
                    <span>{copy.uploadModal.choosePhoto}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoDataUrl(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.uploadModal.removePhoto}</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={processingPhoto}
                onClick={() => fileRef.current?.click()}
                className={`mt-2 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                  photoError
                    ? 'border-rose-400/70 bg-rose-500/[0.06]'
                    : 'border-[#e8c373]/40 bg-white/[0.03] hover:border-[#e8c373]/80 hover:bg-[#e8c373]/[0.06]'
                }`}
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e8c373]/35 bg-[#e8c373]/12 text-[#f7dfa3] shadow-[0_12px_32px_-8px_rgba(232,195,115,0.45)]">
                  <Upload className="h-8 w-8" aria-hidden="true" />
                </span>
                <span className="mt-4 font-display text-lg font-semibold text-white">
                  {copy.uploadModal.dropzoneTitle}
                </span>
                <span className="mt-1 text-xs text-slate-400">
                  {copy.uploadModal.dropzoneSubtitle}
                </span>
              </button>
            )}
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {errorMsg}
            </p>
          )}

          <p className="text-[11px] leading-relaxed text-slate-400">
            {copy.uploadModal.localPreviewNote}
          </p>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/14 px-4 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              {copy.uploadModal.cancel}
            </button>
            <button
              type="submit"
              disabled={processingPhoto}
              className="btn-participate inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-extrabold disabled:opacity-60"
            >
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <Crown className="h-4 w-4 stroke-[2.4] text-[#080502]" />
                <Camera className="h-4 w-4 stroke-[2.4] text-[#080502]" />
              </span>
              <span>{copy.uploadModal.submit} • {prizeLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
