import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkImageProps {
  src?: string;
  alt: string;
  accentColor?: string;
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const RADIUS_CLASS: Record<NonNullable<ArtworkImageProps['rounded']>, string> = {
  sm: 'rounded',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};

export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  accentColor = '#7C3AED',
  className = 'w-full h-full',
  rounded = 'lg',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} ${RADIUS_CLASS[rounded]} relative overflow-hidden flex items-center justify-center bg-[#181426] border border-white/8 select-none`}
        style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, ${accentColor}55, transparent 65%), linear-gradient(145deg, #161322 0%, #0C0A13 100%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <Disc3 className="w-1/3 h-1/3 max-w-12 max-h-12 text-white/40" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} ${RADIUS_CLASS[rounded]} object-cover bg-[#161322]`}
    />
  );
};
