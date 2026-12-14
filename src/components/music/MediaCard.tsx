import React from 'react';
import { Pause, Play } from 'lucide-react';
import { ArtworkImage } from '../common/ArtworkImage';

interface MediaCardProps {
  title: string;
  subtitle: string;
  imageUrl: string;
  accentColor?: string;
  isPlaying?: boolean;
  circular?: boolean;
  onPlay?: () => void;
  onClick: () => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  title,
  subtitle,
  imageUrl,
  accentColor = '#7C3AED',
  isPlaying = false,
  circular = false,
  onPlay,
  onClick,
}) => {
  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="group relative flex flex-col p-3.5 rounded-2xl bg-[#12101A] hover:bg-[#191624] border border-white/[0.06] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-violet-400"
    >
      <div className="relative aspect-square w-full mb-3.5 overflow-hidden">
        <ArtworkImage
          src={imageUrl}
          alt={title}
          accentColor={accentColor}
          rounded={circular ? 'full' : 'xl'}
          className="w-full h-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {onPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlay();
            }}
            aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
            className={`absolute right-2.5 bottom-2.5 w-11 h-11 rounded-full bg-violet-600 hover:bg-violet-500 text-white shadow-xl flex items-center justify-center transition-all duration-200 ${
              isPlaying
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 focus-visible:opacity-100 focus-visible:translate-y-0'
            }`}
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>
        )}
      </div>

      <h3 className="font-display text-sm font-semibold text-white truncate">{title}</h3>
      <p className="text-xs text-[#9893AC] truncate mt-1">{subtitle}</p>
    </div>
  );
};
