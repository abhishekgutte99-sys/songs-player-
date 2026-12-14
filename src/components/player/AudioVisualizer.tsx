import React, { useEffect, useRef } from 'react';
import { audioService } from '../../services/audioService';

interface AudioVisualizerProps {
  isPlaying: boolean;
  accentColor?: string;
  barCount?: number;
  className?: string;
}

/**
 * Lightweight Canvas audio visualizer driven by Web Audio AnalyserNode
 * with smooth fallback harmonic motion when AudioContext is restricted.
 * Pauses animation loop automatically when playback stops to preserve battery/CPU.
 */
export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({
  isPlaying,
  accentColor = '#8B5CF6',
  barCount = 28,
  className = 'w-full h-14',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const data = new Uint8Array(new ArrayBuffer(32));
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const hasFreq = isPlaying && audioService.getFrequencyData(data);
      const gap = 4;
      const barWidth = Math.max(2, (width - gap * (barCount - 1)) / barCount);

      const grad = ctx.createLinearGradient(0, height, 0, 0);
      grad.addColorStop(0, accentColor);
      grad.addColorStop(1, '#60A5FA');
      ctx.fillStyle = grad;

      phase += 0.06;

      for (let i = 0; i < barCount; i++) {
        let ratio = 0.12;
        if (isPlaying && !prefersReduced) {
          if (hasFreq) {
            const bin = Math.min(data.length - 1, Math.floor((i / barCount) * 20));
            const raw = data[bin] / 255;
            ratio = Math.max(0.14, raw * 0.95);
          } else {
            ratio =
              0.22 +
              0.42 * Math.abs(Math.sin(phase + i * 0.42)) +
              0.2 * Math.abs(Math.cos(phase * 1.4 - i * 0.25));
          }
        }
        const barHeight = Math.max(4, ratio * height);
        const x = i * (barWidth + gap);
        const y = height - barHeight;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }

      if (isPlaying && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, accentColor, barCount]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={56}
      className={className}
      aria-hidden="true"
    />
  );
};
