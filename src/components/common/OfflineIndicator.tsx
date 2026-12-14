import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 right-4 z-[80] flex items-center gap-2 rounded-lg bg-amber-500/95 px-3.5 py-2 text-xs font-medium text-zinc-950 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      Offline Mode — Playing cached tracks
    </div>
  );
};
