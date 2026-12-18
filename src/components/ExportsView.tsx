import React from "react";
import { Download, Film } from "lucide-react";
import type { ExportedVideo } from "../types/studio";

interface ExportsViewProps {
  exportsList: ExportedVideo[];
  onBackToStudio: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ExportsView: React.FC<ExportsViewProps> = ({
  exportsList,
  onBackToStudio,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-[#0B0C0E] px-8 py-10">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#22252E] pb-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F4F4F5]">
              Exported Videos
            </h1>
            <p className="text-sm text-[#9CA3AF]">
              Rendered video files ready to preview or download locally.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStudio}
            className="px-4 py-2 rounded-md border border-[#272A33] bg-[#131519] hover:bg-[#1C1F26] text-xs font-medium text-[#F4F4F5] transition-colors cursor-pointer"
          >
            Return to Studio
          </button>
        </div>

        {exportsList.length === 0 ? (
          <div className="rounded-xl border border-[#22252E] bg-[#131519] px-6 py-16 text-center space-y-4">
            <div className="w-11 h-11 rounded-lg border border-[#272A33] bg-[#0B0C0E] mx-auto flex items-center justify-center text-[#9CA3AF]">
              <Film className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
                No exported videos yet
              </h2>
              <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
                Click Export Video in the top bar once your scenes are ready to render a playable video file.
              </p>
            </div>
            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Open Studio
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {exportsList.map((item) => {
              const safeFilename =
                item.title
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/(^-|-$)/g, "") || "framecraft-video";

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#22252E] bg-[#131519] overflow-hidden flex flex-col"
                >
                  <div className="aspect-video bg-black flex items-center justify-center">
                    <video
                      src={item.url}
                      poster={item.thumbnailUrl}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="p-5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-semibold text-[#F4F4F5] truncate">
                        {item.title}
                      </h2>
                      <div className="text-xs font-mono tabular-nums text-[#9CA3AF] mt-1">
                        {item.aspectRatio} · {item.durationSec.toFixed(1)}s ·{" "}
                        {formatBytes(item.sizeBytes)} · {item.extension.toUpperCase()}
                      </div>
                    </div>

                    <a
                      href={item.url}
                      download={`${safeFilename}.${item.extension}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
