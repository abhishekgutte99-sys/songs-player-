import React from 'react';
import { MOODS } from '../../data/catalog';
import type { MoodType } from '../../types/music';

interface MoodSelectorProps {
  selectedMood: MoodType | null;
  onSelect: (mood: MoodType | null) => void;
}

export const MoodSelector: React.FC<MoodSelectorProps> = ({ selectedMood, onSelect }) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="tablist" aria-label="Filter by mood">
      <button
        type="button"
        role="tab"
        aria-selected={selectedMood === null}
        onClick={() => onSelect(null)}
        className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
          selectedMood === null
            ? 'bg-violet-600 text-white'
            : 'bg-[#14111E] text-[#B7B2C8] hover:text-white hover:bg-white/8 border border-white/[0.06]'
        }`}
      >
        All Moods
      </button>
      {MOODS.map((m) => {
        const active = selectedMood === m.id;
        return (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(active ? null : m.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-violet-600 text-white'
                : 'bg-[#14111E] text-[#B7B2C8] hover:text-white hover:bg-white/8 border border-white/[0.06]'
            }`}
          >
            {m.id}
          </button>
        );
      })}
    </div>
  );
};
