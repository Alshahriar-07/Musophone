import { useEffect, useRef, useState } from 'react';
import { VolumeIcon } from '@/components/icons/Transport';
import { usePlayer } from '@/state/player';
import { nextVolumeFromWheel } from './wheelVolume';

interface VolumeControlProps {
  className?: string;
  iconSize?: number;
  open?: boolean;
  onOpen?: () => void;
  /** A short always-visible slider beside the speaker, for the dock. */
  inline?: boolean;
}

export function VolumeControl({ className = '', iconSize = 20, inline = false }: VolumeControlProps) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);
  const level = muted ? 0 : volume;

  const [isOpen, setIsOpen] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const closeTimer = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const clearTimer = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const handlePointerEnter = () => {
    clearTimer();
    setIsOpen(true);
  };

  const handlePointerLeave = () => {
    if (isInteracting) return;
    clearTimer();
    closeTimer.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 280);
  };

  const handleIconClick = (e: React.MouseEvent) => {
    // If clicking on icon on touch or desktop, toggle slider or mute if already open
    if (!isOpen) {
      setIsOpen(true);
    } else {
      toggleMute();
    }
  };

  // Dismiss on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Dismiss on clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDownOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside);
  }, [isOpen]);

  // Wheel volume handler
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const { volume, setVolume } = usePlayer.getState();
      const next = nextVolumeFromWheel(volume, e.deltaY);
      if (next === volume) return;
      e.preventDefault();
      setIsOpen(true);
      setVolume(next);
      handlePointerLeave();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  if (inline) {
    return (
      <div
        ref={containerRef}
        className={`group/volume relative flex items-center gap-1 ${className}`}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
      >
        <button
          type="button"
          className="grid size-8 place-items-center rounded-full text-secondary transition-colors hover:text-primary active:scale-95"
          aria-label={muted ? 'Unmute' : 'Mute'}
          aria-pressed={muted}
          title={muted ? 'Unmute' : `Volume ${Math.round(level * 100)}%`}
          onClick={toggleMute}
        >
          <VolumeIcon level={level} size={iconSize} />
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={level}
          aria-label="Volume"
          className="h-[3px] w-16 cursor-pointer appearance-none rounded-full outline-none [&::-moz-range-thumb]:size-2.5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:opacity-0 [&::-moz-range-thumb]:transition-opacity [&::-webkit-slider-thumb]:size-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:opacity-0 [&::-webkit-slider-thumb]:transition-opacity hover:[&::-moz-range-thumb]:opacity-100 hover:[&::-webkit-slider-thumb]:opacity-100 focus-visible:[&::-moz-range-thumb]:opacity-100 focus-visible:[&::-webkit-slider-thumb]:opacity-100"
          style={{
            backgroundImage: `linear-gradient(to right, var(--systemPrimary) ${level * 100}%, var(--hairline-strong) ${level * 100}%)`,
          }}
          onChange={(e) => setVolume(Number(e.currentTarget.value))}
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative flex items-center"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      {/* Floating Popover Slider: Anchored above the volume icon, does NOT shift player bar */}
      <div
        className={`ui-dialog absolute bottom-[calc(100%+10px)] left-1/2 z-[100] flex -translate-x-1/2 origin-bottom items-center gap-2.5 rounded-[10px] px-3 py-2 transition-all duration-200 ease-out ${
          isOpen
            ? 'pointer-events-auto opacity-100 scale-100 translate-y-0'
            : 'pointer-events-none opacity-0 scale-95 translate-y-1'
        }`}
        role="region"
        aria-label="Volume level slider"
      >
        <span className="w-6 text-right text-[11px] font-semibold tabular-nums text-secondary">
          {Math.round(level * 100)}%
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={level}
          aria-label="Volume"
          tabIndex={isOpen ? 0 : -1}
          className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-white/20 accent-white [&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
          onPointerDown={() => setIsInteracting(true)}
          onPointerUp={() => {
            setIsInteracting(false);
          }}
          onChange={(e) => setVolume(Number(e.currentTarget.value))}
        />
      </div>

      {/* Standalone Volume Speaker Button */}
      <button
        type="button"
        className={`grid size-8 place-items-center rounded-full text-secondary transition-colors hover:text-primary active:scale-95 ${className}`}
        aria-label={muted ? 'Unmute' : 'Mute'}
        aria-pressed={muted}
        title={muted ? 'Unmute' : 'Volume'}
        onClick={handleIconClick}
        onFocus={() => setIsOpen(true)}
        onMouseEnter={() => setIsOpen(true)}
        onPointerEnter={() => setIsOpen(true)}
      >
        <VolumeIcon level={level} size={iconSize} />
      </button>
    </div>
  );
}

// Retain compatibility export for legacy imports if any
export const fadeForVolume = '';
