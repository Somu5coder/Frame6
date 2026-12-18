import type { AspectRatio, BackdropPreset, VideoScene, VideoTemplate } from "../types/studio";

export const BACKDROP_ASSETS: Record<
  BackdropPreset,
  {
    label: string;
    imageUrl?: string;
    gradient: [string, string, string];
  }
> = {
  architecture: {
    label: "Golden Brutalism",
    imageUrl: "/src/assets/images/cinema_studio_architecture_1797563150678.jpg",
    gradient: ["#181614", "#2e241b", "#0e0f12"],
  },
  horizon: {
    label: "Coastal Mist",
    imageUrl: "/src/assets/images/coastal_mist_horizon_1797563150717.jpg",
    gradient: ["#0f1722", "#1e293b", "#090b0f"],
  },
  optics: {
    label: "Amber Optics",
    imageUrl: "/src/assets/images/industrial_design_macro_1797563149618.jpg",
    gradient: ["#141416", "#272017", "#0a0a0c"],
  },
  "charcoal-grid": {
    label: "Charcoal Grid",
    gradient: ["#0d0f14", "#171b24", "#090a0d"],
  },
  "deep-slate": {
    label: "Deep Slate",
    gradient: ["#0a111a", "#162436", "#070a0f"],
  },
  "warm-noir": {
    label: "Warm Noir",
    gradient: ["#171110", "#291a16", "#0b0909"],
  },
};

export const ASPECT_DIMENSIONS: Record<AspectRatio, { width: number; height: number; label: string }> = {
  "16:9": { width: 1280, height: 720, label: "16:9 Landscape" },
  "9:16": { width: 720, height: 1280, label: "9:16 Vertical" },
  "1:1": { width: 1080, height: 1080, label: "1:1 Square" },
};

export function createSceneId(): string {
  return `sc_${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_SCENES: VideoScene[] = [
  {
    id: "sc_intro_01",
    kicker: "01. Architecture",
    headline: "Light Shapes Every Structure",
    caption: "Monolithic concrete meets late-afternoon shadow across quiet urban forms.",
    narration: "Great spaces are sculpted as much by shadow as by stone and steel.",
    durationSec: 4.5,
    motion: "zoom-in",
    transition: "crossfade",
    layout: "editorial-lower",
    accentColor: "#E11D48",
    backdropPreset: "architecture",
  },
  {
    id: "sc_horizon_02",
    kicker: "02. Atmosphere",
    headline: "Where Mist Meets Basalt",
    caption: "A slow coastal study in tonal restraint, stillness, and natural scale.",
    narration: "Along the northern ridge, ocean fog softens the edge between cliff and sky.",
    durationSec: 4.5,
    motion: "pan-right",
    transition: "slide-left",
    layout: "split-kicker",
    accentColor: "#F59E0B",
    backdropPreset: "horizon",
  },
  {
    id: "sc_optics_03",
    kicker: "03. Precision",
    headline: "Crafted Down to the Glass",
    caption: "Machined aluminum housings and amber-coated elements built for cinema.",
    narration: "Every optical element is tuned to preserve warmth, contrast, and tactile character.",
    durationSec: 5,
    motion: "zoom-out",
    transition: "wipe",
    layout: "centered-title",
    accentColor: "#E11D48",
    backdropPreset: "optics",
  },
];

export const VIDEO_TEMPLATES: VideoTemplate[] = [
  {
    id: "tpl-design-monograph",
    title: "Architectural Monograph",
    category: "Documentary · 14s",
    description: "Three-act visual essay pairing concrete light studies with measured kinetic typography.",
    aspectRatio: "16:9",
    previewImage: "/src/assets/images/cinema_studio_architecture_1797563150678.jpg",
    scenes: DEFAULT_SCENES.map(({ id: _omit, ...rest }) => rest),
  },
  {
    id: "tpl-hardware-launch",
    title: "Hardware Product Film",
    category: "Launch · 12s",
    description: "High-contrast product reveal tailored for precision hardware, optics, and industrial releases.",
    aspectRatio: "16:9",
    previewImage: "/src/assets/images/industrial_design_macro_1797563149618.jpg",
    scenes: [
      {
        kicker: "Introducing",
        headline: "Series M Optical System",
        caption: "Zero-compromise prime glass machined from solid aerospace billet.",
        narration: "Introducing the Series M optical system, engineered from solid anodized aluminum.",
        durationSec: 4,
        motion: "zoom-in",
        transition: "crossfade",
        layout: "centered-title",
        accentColor: "#F59E0B",
        backdropPreset: "optics",
      },
      {
        kicker: "Engineering",
        headline: "Warm Amber Multi-Coating",
        caption: "Controls flare cleanly while preserving shadow detail at wide apertures.",
        narration: "Custom multi-coating holds deep contrast even straight into golden hour light.",
        durationSec: 4,
        motion: "pan-left",
        transition: "slide-left",
        layout: "editorial-lower",
        accentColor: "#F59E0B",
        backdropPreset: "charcoal-grid",
      },
      {
        kicker: "Availability",
        headline: "Built for Working Directors",
        caption: "Shipping worldwide in 35mm, 50mm, and 85mm cinema focal lengths.",
        narration: "Available now in three matched cinema focal lengths for studio and field work.",
        durationSec: 4,
        motion: "kinetic-type",
        transition: "wipe",
        layout: "minimal-quote",
        accentColor: "#E11D48",
        backdropPreset: "warm-noir",
      },
    ],
  },
  {
    id: "tpl-vertical-reel",
    title: "Vertical Field Essay",
    category: "Social 9:16 · 12s",
    description: "Portrait-framed story reel designed for mobile viewing with bold typographic rhythm.",
    aspectRatio: "9:16",
    previewImage: "/src/assets/images/coastal_mist_horizon_1797563150717.jpg",
    scenes: [
      {
        kicker: "Field Notes",
        headline: "Six Hours Before Dawn",
        caption: "Tracking coastal fog patterns along the volcanic north shore.",
        narration: "Six hours before dawn, the ridge disappears beneath drifting Atlantic mist.",
        durationSec: 4,
        motion: "zoom-in",
        transition: "crossfade",
        layout: "split-kicker",
        accentColor: "#38BDF8",
        backdropPreset: "horizon",
      },
      {
        kicker: "Method",
        headline: "Shoot Quiet. Cut Tight.",
        caption: "Minimal rigs let natural light and sound carry the narrative.",
        narration: "With a minimal rig, natural light and atmosphere carry every frame.",
        durationSec: 4,
        motion: "kinetic-type",
        transition: "slide-left",
        layout: "centered-title",
        accentColor: "#E11D48",
        backdropPreset: "deep-slate",
      },
      {
        kicker: "Archive 04",
        headline: "Full Episode Online Now",
        caption: "Recorded on location in Iceland with single-lens primes.",
        narration: "Watch the full four-minute field essay in our seasonal archive.",
        durationSec: 4,
        motion: "zoom-out",
        transition: "crossfade",
        layout: "editorial-lower",
        accentColor: "#F59E0B",
        backdropPreset: "architecture",
      },
    ],
  },
];
