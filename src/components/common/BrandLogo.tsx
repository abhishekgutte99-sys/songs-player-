import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', showTagline = false }) => {
  const iconDim = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textClass =
    size === 'lg' ? 'text-3xl tracking-tight' : size === 'sm' ? 'text-base tracking-tight' : 'text-xl tracking-tight';

  return (
    <div className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vybe-logo-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="55%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="#141024" stroke="rgba(167,139,250,0.28)" strokeWidth="1.5" />
        <path
          d="M16 20L30 47C31 49 33 49 34 47L48 20"
          stroke="url(#vybe-logo-grad)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="29.5" y="17" width="5" height="15" rx="2.5" fill="#F8FAFC" />
        <rect x="22" y="22" width="3.5" height="9" rx="1.75" fill="#C084FC" />
        <rect x="38.5" y="22" width="3.5" height="9" rx="1.75" fill="#60A5FA" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className={`font-display font-extrabold text-white ${textClass}`}>VYBE</span>
        {showTagline && (
          <span className="text-[11px] text-[#9893AC] mt-1 font-normal tracking-wide">
            Feel Every Beat. Live Every Moment.
          </span>
        )}
      </div>
    </div>
  );
};
