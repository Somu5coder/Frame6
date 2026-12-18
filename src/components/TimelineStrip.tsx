import React, { useRef } from "react";
import { Mic, Plus } from "lucide-react";
import type { VideoScene } from "../types/studio";

interface TimelineStripProps {
  scenes: VideoScene[];
  selectedSceneId: string;
  currentTime: number;
  totalDuration: number;
  onSelectScene: (id: string) => void;
  onSeek: (timeSec: number) => void;
  onAddScene: () => void;
}

export const TimelineStrip: React.FC<TimelineStripProps> = ({
  scenes,
  selectedSceneId,
  currentTime,
  totalDuration,
  onSelectScene,
  onSeek,
  onAddScene,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || totalDuration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * totalDuration);
  };

  const playheadPct =
    totalDuration > 0 ? Math.max(0, Math.min(100, (currentTime / totalDuration) * 100)) : 0;

  let runningStart = 0;

  return (
    <div className="shrink-0 border-t border-[#22252E] bg-[#0F1115] px-5 py-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-[#9CA3AF]">
          Timeline · Click anywhere to scrub
        </span>
        <button
          type="button"
          onClick={onAddScene}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#D1D5DB] hover:text-white cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Append Scene</span>
        </button>
      </div>

      <div
        ref={trackRef}
        onClick={handleTrackClick}
        className="relative flex items-stretch gap-1.5 h-16 select-none cursor-pointer"
      >
        {scenes.map((scene, index) => {
          const widthPct =
            totalDuration > 0
              ? (Math.max(0.5, scene.durationSec) / totalDuration) * 100
              : 100 / Math.max(1, scenes.length);
          const sceneStart = runningStart;
          runningStart += Math.max(0.5, scene.durationSec);
          const isSelected = scene.id === selectedSceneId;

          return (
            <button
              key={scene.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectScene(scene.id);
                onSeek(sceneStart + 0.35);
              }}
              style={{ width: `${widthPct}%` }}
              className={`group relative rounded-md border px-2.5 py-2 text-left overflow-hidden transition-colors flex flex-col justify-between cursor-pointer ${
                isSelected
                  ? "border-[#E11D48] bg-[#1C1F26]"
                  : "border-[#272A33] bg-[#131519] hover:border-[#4B5563]"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[11px] font-medium text-[#F4F4F5] truncate">
                  {index + 1}. {scene.headline || "Untitled"}
                </span>
                {scene.voiceoverDataUrl && (
                  <Mic className="w-3 h-3 text-[#10B981] shrink-0" />
                )}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-[#9CA3AF]">
                <span className="truncate">{scene.motion}</span>
                <span className="shrink-0">{scene.durationSec.toFixed(1)}s</span>
              </div>
            </button>
          );
        })}

        {/* Playhead */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#E11D48] z-10"
          style={{ left: `${playheadPct}%` }}
        >
          <div className="w-2.5 h-2.5 -ml-1 -mt-1 bg-[#E11D48] rounded-sm" />
        </div>
      </div>
    </div>
  );
};
