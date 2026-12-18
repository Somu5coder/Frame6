import React, { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Loader2,
  Mic,
  Music,
  Plus,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { BACKDROP_ASSETS } from "../data/presets";
import type {
  BackdropPreset,
  SceneLayout,
  SceneMotion,
  SceneTransition,
  VideoProject,
  VideoScene,
  VoiceName,
} from "../types/studio";

interface DirectorSidebarProps {
  project: VideoProject;
  selectedSceneId: string;
  onSelectScene: (id: string) => void;
  onUpdateProject: (patch: Partial<VideoProject>) => void;
  onUpdateScene: (id: string, patch: Partial<VideoScene>) => void;
  onAddScene: () => void;
  onDeleteScene: (id: string) => void;
  onMoveScene: (id: string, dir: -1 | 1) => void;
  onGenerateStoryboard: (
    topic: string,
    style: string,
    sceneCount: number
  ) => Promise<void>;
  isGeneratingBoard: boolean;
  onGenerateSceneVoiceover: (sceneId: string) => Promise<void>;
  onGenerateAllVoiceovers: () => Promise<void>;
  generatingVoiceSceneId: string | null;
  errorBanner: string | null;
  onClearError: () => void;
}

const ACCENT_SWATCHES = [
  "#E11D48",
  "#F59E0B",
  "#38BDF8",
  "#10B981",
  "#F4F4F5",
];

export const DirectorSidebar: React.FC<DirectorSidebarProps> = ({
  project,
  selectedSceneId,
  onSelectScene,
  onUpdateProject,
  onUpdateScene,
  onAddScene,
  onDeleteScene,
  onMoveScene,
  onGenerateStoryboard,
  isGeneratingBoard,
  onGenerateSceneVoiceover,
  onGenerateAllVoiceovers,
  generatingVoiceSceneId,
  errorBanner,
  onClearError,
}) => {
  const [activeTab, setActiveTab] = useState<"ai" | "scene" | "audio">("ai");
  const [topic, setTopic] = useState("");
  const [stylePreset, setStylePreset] = useState("Editorial");
  const [sceneCount, setSceneCount] = useState(4);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const activeScene =
    project.scenes.find((s) => s.id === selectedSceneId) ?? project.scenes[0];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeScene) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUpdateScene(activeScene.id, { customImageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleBgAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdateProject({ bgAudioUrl: url, bgAudioName: file.name });
    e.target.value = "";
  };

  const handleDraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || isGeneratingBoard) return;
    await onGenerateStoryboard(topic, stylePreset, sceneCount);
    setActiveTab("scene");
  };

  return (
    <aside className="w-full lg:w-[370px] shrink-0 border-r border-[#22252E] bg-[#131519] flex flex-col min-h-0">
      {/* Segmented control tabs */}
      <div className="p-3 border-b border-[#22252E]">
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0C0E] rounded-md border border-[#22252E]">
          <button
            type="button"
            onClick={() => setActiveTab("ai")}
            className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "ai"
                ? "bg-[#1C1F26] text-[#F4F4F5]"
                : "text-[#9CA3AF] hover:text-[#F4F4F5]"
            }`}
          >
            AI Director
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("scene")}
            className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "scene"
                ? "bg-[#1C1F26] text-[#F4F4F5]"
                : "text-[#9CA3AF] hover:text-[#F4F4F5]"
            }`}
          >
            Scene Editor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("audio")}
            className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === "audio"
                ? "bg-[#1C1F26] text-[#F4F4F5]"
                : "text-[#9CA3AF] hover:text-[#F4F4F5]"
            }`}
          >
            Voice & Music
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="mx-3 mt-3 p-3 rounded-md border border-[#E11D48]/50 bg-[#E11D48]/10 flex items-start justify-between gap-2 text-xs text-[#FECDD3]">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-[#FECDD3] hover:text-white shrink-0 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === "ai" && (
          <>
            <form onSubmit={handleDraftSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="video-topic"
                  className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
                >
                  Topic, Script, or Video Brief
                </label>
                <textarea
                  id="video-topic"
                  rows={4}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Describe what you want to make a video about — e.g. a 20-second launch film for an electric touring bicycle, or paste rough notes..."
                  className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-3 py-2.5 text-sm text-[#F4F4F5] placeholder-[#6B7280] focus:outline-none focus:border-[#E11D48] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="video-style"
                    className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
                  >
                    Direction Style
                  </label>
                  <select
                    id="video-style"
                    value={stylePreset}
                    onChange={(e) => setStylePreset(e.target.value)}
                    className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-2 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48]"
                  >
                    <option value="Editorial">Editorial Essay</option>
                    <option value="Documentary">Documentary</option>
                    <option value="Product Launch">Product Launch</option>
                    <option value="Minimal Type">Minimal Kinetic Type</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="scene-count"
                    className="block text-xs font-medium text-[#D1D5DB] mb-1.5"
                  >
                    Scenes
                  </label>
                  <select
                    id="scene-count"
                    value={sceneCount}
                    onChange={(e) => setSceneCount(Number(e.target.value))}
                    className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-2 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48]"
                  >
                    <option value={3}>3 Scenes</option>
                    <option value={4}>4 Scenes</option>
                    <option value={5}>5 Scenes</option>
                    <option value={6}>6 Scenes</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={!topic.trim() || isGeneratingBoard}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md text-xs font-semibold text-white bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isGeneratingBoard ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Directing Storyboard...</span>
                  </>
                ) : (
                  <>
                    <Video className="w-3.5 h-3.5" />
                    <span>Draft Storyboard</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-[#22252E] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#D1D5DB]">
                  Quick Prompts
                </span>
              </div>
              <div className="space-y-1.5">
                {[
                  "Why brutalist architecture feels timeless in golden afternoon light",
                  "Product reveal for a precision titanium mechanical camera",
                  "Three habits that transform deep creative focus every morning",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setTopic(sample)}
                    className="w-full text-left px-3 py-2 rounded-md border border-[#22252E] bg-[#0B0C0E] hover:border-[#374151] text-xs text-[#9CA3AF] hover:text-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === "scene" && activeScene && (
          <>
            {/* Scene list header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#D1D5DB]">
                Scenes ({project.scenes.length})
              </span>
              <button
                type="button"
                onClick={onAddScene}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#F4F4F5] hover:text-[#E11D48] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Scene</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {project.scenes.map((scene, idx) => {
                const isSelected = scene.id === activeScene.id;
                return (
                  <div
                    key={scene.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border transition-colors ${
                      isSelected
                        ? "border-[#E11D48] bg-[#1C1F26]"
                        : "border-[#22252E] bg-[#0B0C0E] hover:border-[#374151]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectScene(scene.id)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-medium text-[#F4F4F5] truncate">
                        {idx + 1}. {scene.headline || "Untitled Scene"}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#9CA3AF] mt-0.5">
                        {scene.durationSec.toFixed(1)}s · {scene.motion}
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveScene(scene.id, -1)}
                        className="p-1 text-[#9CA3AF] hover:text-[#F4F4F5] disabled:opacity-30 cursor-pointer"
                        aria-label="Move scene up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === project.scenes.length - 1}
                        onClick={() => onMoveScene(scene.id, 1)}
                        className="p-1 text-[#9CA3AF] hover:text-[#F4F4F5] disabled:opacity-30 cursor-pointer"
                        aria-label="Move scene down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={project.scenes.length <= 1}
                        onClick={() => onDeleteScene(scene.id)}
                        className="p-1 text-[#9CA3AF] hover:text-[#E11D48] disabled:opacity-30 cursor-pointer"
                        aria-label="Delete scene"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active scene fields */}
            <div className="pt-4 border-t border-[#22252E] space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                  Kicker
                </label>
                <input
                  type="text"
                  value={activeScene.kicker}
                  onChange={(e) =>
                    onUpdateScene(activeScene.id, { kicker: e.target.value })
                  }
                  className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-1.5 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                  Headline
                </label>
                <input
                  type="text"
                  value={activeScene.headline}
                  onChange={(e) =>
                    onUpdateScene(activeScene.id, { headline: e.target.value })
                  }
                  className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-1.5 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                  Subtitle / Caption
                </label>
                <textarea
                  rows={2}
                  value={activeScene.caption}
                  onChange={(e) =>
                    onUpdateScene(activeScene.id, { caption: e.target.value })
                  }
                  className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-1.5 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48] resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Duration ({activeScene.durationSec.toFixed(1)}s)
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={0.5}
                    value={activeScene.durationSec}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        durationSec: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#E11D48]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Camera Motion
                  </label>
                  <select
                    value={activeScene.motion}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        motion: e.target.value as SceneMotion,
                      })
                    }
                    className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2 py-1.5 text-xs text-[#F4F4F5]"
                  >
                    <option value="zoom-in">Slow Zoom In</option>
                    <option value="zoom-out">Slow Zoom Out</option>
                    <option value="pan-left">Pan Left</option>
                    <option value="pan-right">Pan Right</option>
                    <option value="kinetic-type">Kinetic Grid Only</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Transition
                  </label>
                  <select
                    value={activeScene.transition}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        transition: e.target.value as SceneTransition,
                      })
                    }
                    className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2 py-1.5 text-xs text-[#F4F4F5]"
                  >
                    <option value="crossfade">Crossfade</option>
                    <option value="slide-left">Slide Left</option>
                    <option value="wipe">Horizontal Wipe</option>
                    <option value="cut">Hard Cut</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                    Layout
                  </label>
                  <select
                    value={activeScene.layout}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        layout: e.target.value as SceneLayout,
                      })
                    }
                    className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2 py-1.5 text-xs text-[#F4F4F5]"
                  >
                    <option value="editorial-lower">Lower Editorial</option>
                    <option value="centered-title">Centered Title</option>
                    <option value="split-kicker">Top Left Lead</option>
                    <option value="minimal-quote">Center Focus</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#D1D5DB] mb-1">
                  Visual Backdrop
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={activeScene.backdropPreset}
                    onChange={(e) =>
                      onUpdateScene(activeScene.id, {
                        backdropPreset: e.target.value as BackdropPreset,
                        customImageUrl: undefined,
                      })
                    }
                    className="flex-1 rounded-md bg-[#0B0C0E] border border-[#272A33] px-2 py-1.5 text-xs text-[#F4F4F5]"
                  >
                    {Object.entries(BACKDROP_ASSETS).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#272A33] bg-[#0B0C0E] hover:border-[#4B5563] text-xs text-[#F4F4F5] whitespace-nowrap cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>
                </div>
                {activeScene.customImageUrl && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#9CA3AF]">
                    <span>Custom image applied</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateScene(activeScene.id, {
                          customImageUrl: undefined,
                        })
                      }
                      className="text-[#E11D48] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-xs font-medium text-[#D1D5DB] mb-1.5">
                  Accent Highlight
                </span>
                <div className="flex items-center gap-2">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onUpdateScene(activeScene.id, { accentColor: hex })
                      }
                      className={`w-6 h-6 rounded-md border cursor-pointer ${
                        activeScene.accentColor === hex
                          ? "border-white scale-110"
                          : "border-[#272A33]"
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Select accent color ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === "audio" && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <label
                htmlFor="narrator-voice"
                className="block text-xs font-medium text-[#D1D5DB]"
              >
                AI Narrator Voice
              </label>
              <select
                id="narrator-voice"
                value={project.voice}
                onChange={(e) =>
                  onUpdateProject({ voice: e.target.value as VoiceName })
                }
                className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-2 text-xs text-[#F4F4F5]"
              >
                <option value="Kore">Kore — Crisp Editorial</option>
                <option value="Charon">Charon — Deep Documentary</option>
                <option value="Puck">Puck — Bright Kinetic</option>
                <option value="Fenrir">Fenrir — Bold Narrative</option>
                <option value="Zephyr">Zephyr — Calm Studio</option>
              </select>

              <button
                type="button"
                disabled={generatingVoiceSceneId !== null}
                onClick={onGenerateAllVoiceovers}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-semibold text-white bg-[#1C1F26] hover:bg-[#272A33] border border-[#323642] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {generatingVoiceSceneId === "ALL" ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating All Voiceovers...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5 text-[#E11D48]" />
                    <span>Generate All Scene Voiceovers</span>
                  </>
                )}
              </button>
            </div>

            {activeScene && (
              <div className="pt-4 border-t border-[#22252E] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#D1D5DB]">
                    Selected Scene Narration
                  </span>
                  {activeScene.voiceoverDataUrl && (
                    <span className="text-[11px] font-mono text-[#10B981]">
                      Audio ready
                    </span>
                  )}
                </div>

                <textarea
                  rows={3}
                  value={activeScene.narration}
                  onChange={(e) =>
                    onUpdateScene(activeScene.id, {
                      narration: e.target.value,
                      voiceoverDataUrl: undefined,
                    })
                  }
                  placeholder="Enter spoken voiceover script for this scene..."
                  className="w-full rounded-md bg-[#0B0C0E] border border-[#272A33] px-2.5 py-2 text-xs text-[#F4F4F5] focus:outline-none focus:border-[#E11D48] resize-none"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={
                      !activeScene.narration.trim() ||
                      generatingVoiceSceneId !== null
                    }
                    onClick={() => onGenerateSceneVoiceover(activeScene.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium bg-[#0B0C0E] hover:bg-[#1C1F26] border border-[#272A33] text-[#F4F4F5] disabled:opacity-50 cursor-pointer"
                  >
                    {generatingVoiceSceneId === activeScene.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Synthesizing...</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        <span>Synthesize Scene</span>
                      </>
                    )}
                  </button>

                  {activeScene.voiceoverDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateScene(activeScene.id, {
                          voiceoverDataUrl: undefined,
                        })
                      }
                      className="px-2.5 py-2 rounded-md text-xs text-[#9CA3AF] hover:text-[#E11D48] border border-[#272A33] bg-[#0B0C0E] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-[#22252E] space-y-3">
              <span className="block text-xs font-medium text-[#D1D5DB]">
                Background Soundtrack
              </span>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleBgAudioUpload}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-md text-xs font-medium bg-[#0B0C0E] hover:bg-[#1C1F26] border border-[#272A33] text-[#F4F4F5] cursor-pointer"
                >
                  <Music className="w-3.5 h-3.5" />
                  <span className="truncate">
                    {project.bgAudioName || "Upload MP3 / WAV Track"}
                  </span>
                </button>
                {project.bgAudioUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProject({
                        bgAudioUrl: undefined,
                        bgAudioName: undefined,
                      })
                    }
                    className="p-2 rounded-md border border-[#272A33] bg-[#0B0C0E] text-[#9CA3AF] hover:text-[#E11D48] cursor-pointer"
                    aria-label="Remove background music"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {project.bgAudioUrl && (
                <div>
                  <label className="block text-xs text-[#9CA3AF] mb-1">
                    Music Volume ({Math.round(project.bgAudioVolume * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={project.bgAudioVolume}
                    onChange={(e) =>
                      onUpdateProject({
                        bgAudioVolume: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#E11D48]"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
