import React, { useState } from "react";
import { ArrowRight, Film } from "lucide-react";
import { VIDEO_TEMPLATES } from "../data/presets";
import type { VideoTemplate } from "../types/studio";

interface TemplatesViewProps {
  onLoadTemplate: (template: VideoTemplate) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  onLoadTemplate,
}) => {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="flex-1 overflow-y-auto bg-[#0B0C0E] px-8 py-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="space-y-2 border-b border-[#22252E] pb-6">
          <h1
            className="font-display text-3xl font-bold tracking-tight text-[#F4F4F5]"
            style={{ textWrap: "balance" }}
          >
            Curated Video Templates
          </h1>
          <p className="text-sm text-[#9CA3AF] max-w-2xl">
            Start from a pre-paced multi-scene structure with matched camera motion, transitions, and editorial typography. Replace any line or photo in the studio.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {VIDEO_TEMPLATES.map((tpl) => {
            const hasFailed = failedImages[tpl.id];
            return (
              <div
                key={tpl.id}
                className="rounded-xl border border-[#22252E] bg-[#131519] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video w-full bg-[#1C1F26] overflow-hidden relative">
                    {!hasFailed ? (
                      <img
                        src={tpl.previewImage}
                        alt={tpl.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({
                            ...prev,
                            [tpl.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-[#161920] text-[#9CA3AF]">
                        <Film className="w-6 h-6" />
                        <span className="text-xs font-medium">{tpl.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2">
                    <div className="text-xs font-mono text-[#9CA3AF]">
                      {tpl.category} · {tpl.aspectRatio}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#F4F4F5]">
                      {tpl.title}
                    </h2>
                    <p className="text-sm text-[#9CA3AF] leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onLoadTemplate(tpl)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md border border-[#2D313D] bg-[#1C1F26] hover:bg-[#272B36] text-xs font-semibold text-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    <span>Load into Studio</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
