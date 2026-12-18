import React from "react";
import { Download, Loader2 } from "lucide-react";

export type StudioView = "studio" | "templates" | "exports";

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  exportCount: number;
  isExporting: boolean;
  exportProgress: number;
  onExportVideo: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  exportCount,
  isExporting,
  exportProgress,
  onExportVideo,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-[#22252E] bg-[#0B0C0E] px-6 flex items-center justify-between gap-8">
      <button
        type="button"
        onClick={() => onSelectView("studio")}
        className="font-display text-lg font-bold tracking-tight text-[#F4F4F5] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E11D48]"
      >
        Framecraft
      </button>

      <nav className="flex items-center gap-7" aria-label="Primary navigation">
        <button
          type="button"
          onClick={() => onSelectView("studio")}
          className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeView === "studio"
              ? "text-[#F4F4F5]"
              : "text-[#9CA3AF] hover:text-[#F4F4F5]"
          }`}
        >
          Studio
          {activeView === "studio" && (
            <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#E11D48]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectView("templates")}
          className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeView === "templates"
              ? "text-[#F4F4F5]"
              : "text-[#9CA3AF] hover:text-[#F4F4F5]"
          }`}
        >
          Templates
          {activeView === "templates" && (
            <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#E11D48]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectView("exports")}
          className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            activeView === "exports"
              ? "text-[#F4F4F5]"
              : "text-[#9CA3AF] hover:text-[#F4F4F5]"
          }`}
        >
          Exports{exportCount > 0 ? ` (${exportCount})` : ""}
          {activeView === "exports" && (
            <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-[#E11D48]" />
          )}
        </button>
      </nav>

      <div className="shrink-0">
        <button
          type="button"
          disabled={isExporting}
          onClick={onExportVideo}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="tabular-nums">Rendering {exportProgress}%</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Export Video</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
