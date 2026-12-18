export type AspectRatio = "16:9" | "9:16" | "1:1";

export type SceneMotion =
  | "zoom-in"
  | "zoom-out"
  | "pan-left"
  | "pan-right"
  | "kinetic-type";

export type SceneTransition = "crossfade" | "slide-left" | "wipe" | "cut";

export type SceneLayout =
  | "editorial-lower"
  | "centered-title"
  | "split-kicker"
  | "minimal-quote";

export type BackdropPreset =
  | "architecture"
  | "horizon"
  | "optics"
  | "charcoal-grid"
  | "deep-slate"
  | "warm-noir";

export type VoiceName = "Kore" | "Puck" | "Charon" | "Fenrir" | "Zephyr";

export interface VideoScene {
  id: string;
  kicker: string;
  headline: string;
  caption: string;
  narration: string;
  durationSec: number;
  motion: SceneMotion;
  transition: SceneTransition;
  layout: SceneLayout;
  accentColor: string;
  backdropPreset: BackdropPreset;
  customImageUrl?: string;
  voiceoverDataUrl?: string;
  voiceoverDurationSec?: number;
}

export interface VideoProject {
  title: string;
  aspectRatio: AspectRatio;
  voice: VoiceName;
  showProgressBar: boolean;
  showFilmGrain: boolean;
  bgAudioUrl?: string;
  bgAudioName?: string;
  bgAudioVolume: number;
  scenes: VideoScene[];
}

export interface VideoTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  aspectRatio: AspectRatio;
  previewImage: string;
  scenes: Omit<VideoScene, "id">[];
}

export interface ExportedVideo {
  id: string;
  title: string;
  url: string;
  mimeType: string;
  extension: string;
  aspectRatio: AspectRatio;
  durationSec: number;
  sizeBytes: number;
  createdAt: string;
  thumbnailUrl: string;
}
