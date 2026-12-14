import React from 'react';
import { ArrowDown, ArrowUp, ListMusic, Play, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePlayer } from '../../context/PlayerContext';
import { formatTime } from '../../utils/formatTime';
import { ArtworkImage } from '../common/ArtworkImage';

export const QueueDrawer: React.FC = () => {
  const {
    queue,
    queueIndex,
    currentSong,
    isQueueOpen,
    setQueueOpen,
    playPlaylist,
    removeFromQueue,
    reorderQueue,
    clearQueue,
  } = usePlayer();

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setQueueOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Playback Queue"
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-[#110F19] border-l border-white/10 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
              <div className="flex items-center gap-2.5">
                <ListMusic className="w-5 h-5 text-violet-400" />
                <h2 className="font-display text-base font-semibold text-white">Up Next</h2>
                <span className="text-xs text-[#9893AC] tabular-nums">· {queue.length} tracks</span>
              </div>
              <div className="flex items-center gap-2">
                {queue.length > 1 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#9893AC] hover:text-white rounded-lg hover:bg-white/6 transition-colors whitespace-nowrap"
                  >
                    Clear upcoming
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setQueueOpen(false)}
                  aria-label="Close queue"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {currentSong && (
                <div>
                  <p className="text-xs font-medium text-[#9893AC] px-2 mb-2">Now Playing</p>
                  <div className="flex items-center gap-3 p-2.5 rounded-xl bg-violet-600/12 border border-violet-500/25">
                    <ArtworkImage
                      src={currentSong.coverUrl}
                      alt={currentSong.title}
                      accentColor={currentSong.accentColor}
                      className="w-11 h-11 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">{currentSong.title}</p>
                      <p className="text-xs text-[#9893AC] truncate">{currentSong.artist}</p>
                    </div>
                    <span className="text-xs text-violet-300 font-mono-tabular">
                      {formatTime(currentSong.duration)}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-medium text-[#9893AC] px-2 mb-2">Queue Order</p>
                {queue.length === 0 ? (
                  <p className="text-sm text-[#9893AC] px-2 py-8 text-center">
                    Your queue is empty. Select any track to start listening.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {queue.map((track, idx) => {
                      const isActive = idx === queueIndex;
                      return (
                        <li
                          key={`${track.id}-${idx}`}
                          className={`group flex items-center gap-2.5 p-2 rounded-xl transition-colors ${
                            isActive ? 'bg-white/8' : 'hover:bg-white/5'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => playPlaylist(queue, idx)}
                            aria-label={`Play ${track.title}`}
                            className="relative w-10 h-10 shrink-0 rounded-lg overflow-hidden"
                          >
                            <ArtworkImage
                              src={track.coverUrl}
                              alt={track.title}
                              accentColor={track.accentColor}
                              className="w-10 h-10"
                              rounded="md"
                            />
                            <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <Play className="w-4 h-4 text-white fill-white" />
                            </span>
                          </button>

                          <div
                            onClick={() => playPlaylist(queue, idx)}
                            className="min-w-0 flex-1 cursor-pointer"
                          >
                            <p className={`text-sm truncate ${isActive ? 'text-violet-300 font-medium' : 'text-white'}`}>
                              {track.title}
                            </p>
                            <p className="text-xs text-[#9893AC] truncate">{track.artist}</p>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => reorderQueue(idx, idx - 1)}
                              aria-label={`Move ${track.title} up`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 disabled:opacity-25 disabled:pointer-events-none"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === queue.length - 1}
                              onClick={() => reorderQueue(idx, idx + 1)}
                              aria-label={`Move ${track.title} down`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-white hover:bg-white/8 disabled:opacity-25 disabled:pointer-events-none"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromQueue(idx)}
                              aria-label={`Remove ${track.title} from queue`}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9893AC] hover:text-rose-400 hover:bg-rose-500/10"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
