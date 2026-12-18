import React from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { ASPECT_DIMENSIONS } from "../data/presets";
import type { AspectRatio, VideoProject } from "../types/studio";

interface StagePreviewProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  project: VideoProject;
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  isMuted: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onUpdateProject: (patch: Partial<VideoProject>) => void;
}

function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export const StagePreview: React.FC<StagePreviewProps> = ({
  canvasRef,
  project,
  currentTime,
  totalDuration,
  isPlaying,
  isMuted,
  onTogglePlay,
  onRestart,
  onToggleMute,
  onChangeAspectRatio,
  onUpdateProject,
}) => {
  const dims = ASPECT_DIMENSIONS[project.aspectRatio];

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#0B0C0E]">
      {/* Workspace sub-toolbar */}
      <div className="px-5 py-2.5 border-b border-[#22252E] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <input
            type="text"
            value={project.title}
            onChange={(e) => onUpdateProject({ title: e.target.value })}
            aria-label="Project title"
            className="bg-transparent text-sm font-semibold text-[#F4F4F5] focus:outline-none border-b border-transparent focus:border-[#E11D48] truncate max-w-[260px]"
          />
          <span className="text-xs text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
            {dims.width}×{dims.height} · {project.scenes.length} scenes
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 p-0.5 bg-[#131519] border border-[#22252E] rounded-md">
            {(["16:9", "9:16", "1:1"] as AspectRatio[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => onChangeAspectRatio(ratio)}
                className={`px-2.5 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap cursor-pointer ${
                  project.aspectRatio === ratio
                    ? "bg-[#22252E] text-[#F4F4F5]"
                    : "text-[#9CA3AF] hover:text-[#F4F4F5]"
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateProject({ showProgressBar: !project.showProgressBar })
            }
            className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap cursor-pointer ${
              project.showProgressBar
                ? "border-[#374151] bg-[#1C1F26] text-[#F4F4F5]"
                : "border-[#22252E] bg-transparent text-[#9CA3AF]"
            }`}
          >
            Progress Bar
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateProject({ showFilmGrain: !project.showFilmGrain })
            }
            className={`px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap cursor-pointer ${
              project.showFilmGrain
                ? "border-[#374151] bg-[#1C1F26] text-[#F4F4F5]"
                : "border-[#22252E] bg-transparent text-[#9CA3AF]"
            }`}
          >
            Vignette
          </button>
        </div>
      </div>

      {/* Live Canvas Stage */}
      <div className="flex-1 flex items-center justify-center p-6 min-h-0 overflow-hidden">
        <div
          className="relative flex items-center justify-center rounded-lg overflow-hidden border border-[#22252E] bg-black shadow-2xl"
          style={{
            aspectRatio: `${dims.width} / ${dims.height}`,
            maxHeight: "100%",
            maxWidth: "100%",
            height: project.aspectRatio === "9:16" ? "100%" : "auto",
            width: project.aspectRatio === "16:9" ? "100%" : "auto",
          }}
        >
          <canvas
            ref={canvasRef}
            width={dims.width}
            height={dims.height}
            onClick={onTogglePlay}
            className="w-full h-full object-contain cursor-pointer block"
          />
        </div>
      </div>

      {/* Transport Bar */}
      <div className="px-5 py-2.5 border-t border-[#22252E] bg-[#131519] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#F4F4F5] hover:bg-white text-[#0B0C0E] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="p-2 rounded-md border border-[#272A33] bg-[#0B0C0E] text-[#9CA3AF] hover:text-[#F4F4F5] transition-colors cursor-pointer"
            aria-label="Restart playback"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-md border border-[#272A33] bg-[#0B0C0E] text-[#9CA3AF] hover:text-[#F4F4F5] transition-colors cursor-pointer"
            aria-label={isMuted ? "Unmute audio" : "Mute audio"}
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="font-mono text-xs tabular-nums text-[#D1D5DB]">
          <span>{formatTimecode(currentTime)}</span>
          <span className="text-[#6B7280] mx-1.5">/</span>
          <span className="text-[#9CA3AF]">{formatTimecode(totalDuration)}</span>
        </div>
      </div>
    </div>
  );
};
