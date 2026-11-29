import React, { useState } from 'react';
import { X, Upload, Eye, EyeOff, Loader2, User } from 'lucide-react';
import { useResumeStore } from '../../store/useResumeStore';
import { useAuthStore } from '../../store/useAuthStore';
import { uploadProfilePhotoToStorage } from '../../lib/firestoreService';
import { useToastStore } from '../ui/Toast';
import { PhotoShape } from '../../types/resume';

interface PhotoEditorModalProps {
  open: boolean;
  onClose: () => void;
}

export function PhotoEditorModal({ open, onClose }: PhotoEditorModalProps) {
  const { resume, updatePhoto, updatePersonal } = useResumeStore();
  const { firebaseUser } = useAuthStore();
  const pushToast = useToastStore((s) => s.push);
  const [uploading, setUploading] = useState(false);

  if (!open) return null;

  const photo = resume.styles.photo;
  const photoUrl = resume.content.personal.photoUrl;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Immediate local preview
    const reader = new FileReader();
    reader.onload = () => {
      updatePersonal({ photoUrl: String(reader.result || '') });
      updatePhoto({ visible: true });
    };
    reader.readAsDataURL(file);

    // Optional Firebase Storage upload if authenticated
    if (firebaseUser && firebaseUser.emailVerified) {
      setUploading(true);
      try {
        const url = await uploadProfilePhotoToStorage(firebaseUser.uid, file);
        updatePersonal({ photoUrl: url });
        pushToast('success', 'Photo uploaded to cloud storage.');
      } catch {
        pushToast('info', 'Using embedded photo preview.');
      } finally {
        setUploading(false);
      }
    }
  };

  const radiusClass =
    photo.shape === 'circle'
      ? 'rounded-full'
      : photo.shape === 'rounded'
      ? 'rounded-2xl'
      : 'rounded-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4 no-print">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Profile Photo & Frame Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust crop, zoom, frame shape, or hide photo for strict US ATS submissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="flex flex-col items-center gap-3 shrink-0">
            <div
              className={`w-32 h-32 overflow-hidden bg-slate-100 dark:bg-slate-800 flex items-center justify-center ${radiusClass} ${
                photo.shadow ? 'shadow-lg' : ''
              } ${!photo.visible ? 'opacity-40' : ''}`}
              style={{
                borderWidth: photo.borderWidth,
                borderStyle: 'solid',
                borderColor: photo.borderColor,
              }}
            >
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Headshot preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{
                    transform: `scale(${photo.zoom}) translate(${photo.offsetX}%, ${photo.offsetY}%)`,
                  }}
                />
              ) : (
                <User className="w-10 h-10 text-slate-400" />
              )}
            </div>

            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>Upload Photo</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="flex-1 w-full space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Show Photo on Resume
              </span>
              <button
                type="button"
                onClick={() => updatePhoto({ visible: !photo.visible })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  photo.visible
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                {photo.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{photo.visible ? 'Visible' : 'Hidden (ATS)'}</span>
              </button>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Frame Shape
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['circle', 'rounded', 'square'] as PhotoShape[]).map((shape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => updatePhoto({ shape })}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                      photo.shape === shape
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                <span>Zoom</span>
                <span className="tabular-nums font-mono">{photo.zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.05}
                value={photo.zoom}
                onChange={(e) => updatePhoto({ zoom: Number(e.target.value) })}
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                  <span>Horizontal</span>
                  <span className="tabular-nums font-mono">{photo.offsetX}%</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={photo.offsetX}
                  onChange={(e) => updatePhoto({ offsetX: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                  <span>Vertical</span>
                  <span className="tabular-nums font-mono">{photo.offsetY}%</span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={photo.offsetY}
                  onChange={(e) => updatePhoto({ offsetY: Number(e.target.value) })}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-400">Border</span>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={photo.borderWidth}
                  onChange={(e) => updatePhoto({ borderWidth: Number(e.target.value) })}
                  className="w-14 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                />
                <input
                  type="color"
                  value={photo.borderColor}
                  onChange={(e) => updatePhoto({ borderColor: e.target.value })}
                  className="w-7 h-7 rounded cursor-pointer border-0"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={photo.shadow}
                  onChange={(e) => updatePhoto({ shadow: e.target.checked })}
                  className="rounded accent-indigo-600"
                />
                <span>Drop Shadow</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
