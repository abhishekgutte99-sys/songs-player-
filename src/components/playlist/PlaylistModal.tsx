import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ARTWORK, MOODS } from '../../data/catalog';
import type { Playlist } from '../../types/music';
import { BLUEPRINT_LIMITS } from '../../utils/validation';
import { ArtworkImage } from '../common/ArtworkImage';

const COVER_PRESETS = [
  { label: 'Midnight', url: ARTWORK.midnightEchoes },
  { label: 'Velvet', url: ARTWORK.velvetHorizon },
  { label: 'Monsoon', url: ARTWORK.monsoonRaga },
  { label: 'Kinetic', url: ARTWORK.kineticPulse },
  { label: 'Amber', url: ARTWORK.amberSolitude },
  { label: 'Stage', url: ARTWORK.hero },
];

interface PlaylistModalProps {
  open: boolean;
  initialPlaylist?: Playlist | null;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    description: string;
    coverUrl: string;
    isPublic: boolean;
    mood: string;
  }) => Promise<void>;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  open,
  initialPlaylist,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>(ARTWORK.midnightEchoes);
  const [isPublic, setIsPublic] = useState(true);
  const [mood, setMood] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialPlaylist) {
      setName(initialPlaylist.name);
      setDescription(initialPlaylist.description);
      setCoverUrl(initialPlaylist.coverUrl || ARTWORK.midnightEchoes);
      setIsPublic(initialPlaylist.isPublic);
      setMood(initialPlaylist.mood || '');
    } else {
      setName('');
      setDescription('');
      setCoverUrl(ARTWORK.midnightEchoes);
      setIsPublic(true);
      setMood('');
    }
  }, [open, initialPlaylist]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSubmit({ name, description, coverUrl, isPublic, mood });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#13101D] border border-white/10 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-bold text-white">
            {initialPlaylist ? 'Edit Playlist' : 'Create Playlist'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="flex items-start gap-4">
            <ArtworkImage
              src={coverUrl}
              alt={name || 'Playlist artwork'}
              className="w-24 h-24 shrink-0"
              rounded="xl"
            />
            <div className="flex-1 space-y-2">
              <p className="text-xs font-medium text-[#9893AC]">Choose artwork preset</p>
              <div className="grid grid-cols-3 gap-2">
                {COVER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCoverUrl(preset.url)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      coverUrl === preset.url
                        ? 'bg-violet-600 text-white'
                        : 'bg-white/5 text-[#B7B2C8] hover:bg-white/10'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="pl-name" className="block text-xs font-medium text-[#9893AC] mb-1.5">
              Playlist Name
            </label>
            <input
              id="pl-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.PLAYLIST_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Late Night Drive"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/10 text-sm text-white placeholder-[#6B6680] focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label htmlFor="pl-desc" className="block text-xs font-medium text-[#9893AC] mb-1.5">
              Description
            </label>
            <textarea
              id="pl-desc"
              rows={2}
              maxLength={BLUEPRINT_LIMITS.PLAYLIST_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Set the tone for this collection..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0912] border border-white/10 text-sm text-white placeholder-[#6B6680] focus:outline-none focus:border-violet-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pl-mood" className="block text-xs font-medium text-[#9893AC] mb-1.5">
                Mood Tag
              </label>
              <select
                id="pl-mood"
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#0B0912] border border-white/10 text-sm text-white focus:outline-none focus:border-violet-500"
              >
                <option value="">Any mood</option>
                {MOODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pl-cover" className="block text-xs font-medium text-[#9893AC] mb-1.5">
                Custom Cover URL (optional)
              </label>
              <input
                id="pl-cover"
                type="text"
                maxLength={BLUEPRINT_LIMITS.URL_MAX}
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2.5 rounded-xl bg-[#0B0912] border border-white/10 text-sm text-white placeholder-[#6B6680] focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-4 h-4 rounded accent-violet-600"
            />
            <span className="text-sm text-[#D6D2E4]">Make playlist visible to other listeners</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/8">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#9893AC] hover:text-white hover:bg-white/6 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
            >
              {saving ? 'Saving...' : initialPlaylist ? 'Save Changes' : 'Create Playlist'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
