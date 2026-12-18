import { BACKDROP_ASSETS } from "../data/presets";
import type { VideoProject, VideoScene } from "../types/studio";

export type ImageCache = Map<string, HTMLImageElement>;

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function easeInOutQuad(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5 ? 2 * clamped * clamped : 1 - Math.pow(-2 * clamped + 2, 2) / 2;
}

export function getSceneImageSrc(scene: VideoScene): string | undefined {
  if (scene.customImageUrl) return scene.customImageUrl;
  return BACKDROP_ASSETS[scene.backdropPreset]?.imageUrl;
}

export async function preloadProjectImages(
  scenes: VideoScene[],
  cache: ImageCache
): Promise<void> {
  const urls = Array.from(
    new Set(scenes.map(getSceneImageSrc).filter((u): u is string => Boolean(u)))
  );
  await Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const existing = cache.get(url);
          if (existing && existing.complete && existing.naturalWidth > 0) {
            resolve();
            return;
          }
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            cache.set(url, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  scene: VideoScene,
  progress: number,
  width: number,
  height: number,
  cache: ImageCache
) {
  const preset = BACKDROP_ASSETS[scene.backdropPreset] ?? BACKDROP_ASSETS["charcoal-grid"];
  const [c0, c1, c2] = preset.gradient;

  // Base gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, c0);
  grad.addColorStop(0.55, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const imgSrc = getSceneImageSrc(scene);
  const img = imgSrc ? cache.get(imgSrc) : undefined;

  const p = easeInOutQuad(progress);

  if (img && img.complete && img.naturalWidth > 0 && scene.motion !== "kinetic-type") {
    const imgAspect = img.naturalWidth / img.naturalHeight;
    const canvasAspect = width / height;

    let baseW = width;
    let baseH = height;
    if (imgAspect > canvasAspect) {
      baseH = height;
      baseW = height * imgAspect;
    } else {
      baseW = width;
      baseH = width / imgAspect;
    }

    let scale = 1.06;
    let offsetX = 0;
    let offsetY = 0;

    if (scene.motion === "zoom-in") {
      scale = 1.02 + p * 0.14;
    } else if (scene.motion === "zoom-out") {
      scale = 1.16 - p * 0.14;
    } else if (scene.motion === "pan-left") {
      scale = 1.12;
      offsetX = (0.5 - p) * width * 0.08;
    } else if (scene.motion === "pan-right") {
      scale = 1.12;
      offsetX = (p - 0.5) * width * 0.08;
    }

    const drawW = baseW * scale;
    const drawH = baseH * scale;
    const drawX = (width - drawW) / 2 + offsetX;
    const drawY = (height - drawH) / 2 + offsetY;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
  } else {
    // Procedural kinetic architectural grid + subtle ambient light sweep
    ctx.save();
    const gridSpacing = Math.round(Math.min(width, height) / 10);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
    ctx.lineWidth = 1;
    const drift = (progress - 0.5) * 32;

    for (let x = (drift % gridSpacing) - gridSpacing; x < width + gridSpacing; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = (drift * 0.5 % gridSpacing) - gridSpacing; y < height + gridSpacing; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Subtle moving accent glow
    const glowX = width * (0.25 + progress * 0.5);
    const glowY = height * (0.35 + Math.sin(progress * Math.PI) * 0.12);
    const radial = ctx.createRadialGradient(glowX, glowY, 10, glowX, glowY, Math.max(width, height) * 0.55);
    radial.addColorStop(0, `${scene.accentColor}26`);
    radial.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Contrast scrim for legible typography
  const scrim = ctx.createLinearGradient(0, 0, 0, height);
  if (scene.layout === "editorial-lower") {
    scrim.addColorStop(0, "rgba(8, 9, 12, 0.18)");
    scrim.addColorStop(0.45, "rgba(8, 9, 12, 0.36)");
    scrim.addColorStop(1, "rgba(8, 9, 12, 0.86)");
  } else {
    scrim.addColorStop(0, "rgba(8, 9, 12, 0.56)");
    scrim.addColorStop(0.5, "rgba(8, 9, 12, 0.48)");
    scrim.addColorStop(1, "rgba(8, 9, 12, 0.72)");
  }
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, height);
}

function drawTypography(
  ctx: CanvasRenderingContext2D,
  scene: VideoScene,
  localTime: number,
  width: number,
  height: number
) {
  const isPortrait = height > width;
  const padX = Math.round(width * (isPortrait ? 0.09 : 0.075));
  const padY = Math.round(height * 0.085);
  const maxTextW = width - padX * 2;

  const kickerAppear = easeOutCubic(localTime / 0.45);
  const headlineAppear = easeOutCubic((localTime - 0.08) / 0.55);
  const captionAppear = easeOutCubic((localTime - 0.2) / 0.55);

  const kickerSize = Math.round(Math.min(width, height) * (isPortrait ? 0.032 : 0.024));
  const headlineSize = Math.round(Math.min(width, height) * (isPortrait ? 0.082 : 0.074));
  const captionSize = Math.round(Math.min(width, height) * (isPortrait ? 0.035 : 0.028));

  ctx.save();
  ctx.textBaseline = "top";

  const drawTextBlock = (
    align: "left" | "center",
    anchorX: number,
    computeStartY: (totalH: number) => number
  ) => {
    ctx.textAlign = align;

    ctx.font = `600 ${headlineSize}px "Bricolage Grotesque", system-ui, sans-serif`;
    const headlineLines = wrapText(ctx, scene.headline, maxTextW * (align === "center" ? 0.88 : 0.92));
    const headlineLineH = Math.round(headlineSize * 1.08);

    ctx.font = `400 ${captionSize}px "DM Sans", system-ui, sans-serif`;
    const captionLines = wrapText(ctx, scene.caption, maxTextW * (align === "center" ? 0.8 : 0.78));
    const captionLineH = Math.round(captionSize * 1.42);

    const kickerH = scene.kicker ? kickerSize + 18 : 0;
    const headlineH = headlineLines.length * headlineLineH;
    const captionH = captionLines.length > 0 ? 18 + captionLines.length * captionLineH : 0;
    const totalH = kickerH + headlineH + captionH;

    let y = computeStartY(totalH);

    if (scene.kicker) {
      ctx.save();
      ctx.globalAlpha *= kickerAppear;
      ctx.font = `500 ${kickerSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = scene.accentColor || "#E11D48";
      const yOff = (1 - kickerAppear) * 14;
      ctx.fillText(scene.kicker, anchorX, y + yOff);
      ctx.restore();
      y += kickerH;
    }

    ctx.save();
    ctx.globalAlpha *= headlineAppear;
    ctx.font = `700 ${headlineSize}px "Bricolage Grotesque", system-ui, sans-serif`;
    ctx.fillStyle = "#F4F4F5";
    const hOff = (1 - headlineAppear) * 20;
    for (let i = 0; i < headlineLines.length; i++) {
      ctx.fillText(headlineLines[i], anchorX, y + hOff + i * headlineLineH);
    }
    ctx.restore();
    y += headlineH + 18;

    if (captionLines.length > 0) {
      ctx.save();
      ctx.globalAlpha *= captionAppear;
      ctx.font = `400 ${captionSize}px "DM Sans", system-ui, sans-serif`;
      ctx.fillStyle = "rgba(244, 244, 245, 0.82)";
      const cOff = (1 - captionAppear) * 16;
      for (let i = 0; i < captionLines.length; i++) {
        ctx.fillText(captionLines[i], anchorX, y + cOff + i * captionLineH);
      }
      ctx.restore();
    }
  };

  if (scene.layout === "centered-title") {
    drawTextBlock("center", width / 2, (totalH) => (height - totalH) / 2);
  } else if (scene.layout === "split-kicker") {
    drawTextBlock("left", padX, () => padY + Math.round(height * 0.06));
  } else if (scene.layout === "minimal-quote") {
    drawTextBlock("center", width / 2, (totalH) => height * 0.56 - totalH / 2);
  } else {
    // editorial-lower
    drawTextBlock("left", padX, (totalH) => height - padY - totalH - 16);
  }

  ctx.restore();
}

function renderSingleScene(
  ctx: CanvasRenderingContext2D,
  scene: VideoScene,
  localTime: number,
  width: number,
  height: number,
  cache: ImageCache
) {
  const progress = Math.max(0, Math.min(1, localTime / Math.max(scene.durationSec, 0.1)));
  drawBackdrop(ctx, scene, progress, width, height, cache);
  drawTypography(ctx, scene, localTime, width, height);
}

let scratchCanvas: HTMLCanvasElement | null = null;
function getScratchCanvas(width: number, height: number): HTMLCanvasElement {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement("canvas");
  }
  if (scratchCanvas.width !== width || scratchCanvas.height !== height) {
    scratchCanvas.width = width;
    scratchCanvas.height = height;
  }
  return scratchCanvas;
}

export function getTotalDuration(scenes: VideoScene[]): number {
  return scenes.reduce((acc, s) => acc + Math.max(0.5, s.durationSec), 0);
}

export function getSceneAtTime(
  scenes: VideoScene[],
  timeSec: number
): {
  index: number;
  scene: VideoScene;
  localTime: number;
  prevScene: VideoScene | null;
} | null {
  if (scenes.length === 0) return null;
  let elapsed = 0;
  for (let i = 0; i < scenes.length; i++) {
    const dur = Math.max(0.5, scenes[i].durationSec);
    if (timeSec <= elapsed + dur || i === scenes.length - 1) {
      return {
        index: i,
        scene: scenes[i],
        localTime: Math.max(0, Math.min(dur, timeSec - elapsed)),
        prevScene: i > 0 ? scenes[i - 1] : null,
      };
    }
    elapsed += dur;
  }
  return null;
}

export function renderProjectFrame(
  ctx: CanvasRenderingContext2D,
  project: VideoProject,
  timeSec: number,
  width: number,
  height: number,
  cache: ImageCache
) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0B0C0E";
  ctx.fillRect(0, 0, width, height);

  const info = getSceneAtTime(project.scenes, timeSec);
  if (!info) return;

  const { scene, localTime, prevScene } = info;
  const transDur = scene.transition === "cut" ? 0 : 0.45;

  if (prevScene && transDur > 0 && localTime < transDur) {
    const t = easeInOutQuad(localTime / transDur);
    // Draw outgoing scene tail
    renderSingleScene(ctx, prevScene, prevScene.durationSec, width, height, cache);

    const scratch = getScratchCanvas(width, height);
    const sctx = scratch.getContext("2d");
    if (sctx) {
      sctx.clearRect(0, 0, width, height);
      renderSingleScene(sctx, scene, localTime, width, height, cache);

      ctx.save();
      if (scene.transition === "crossfade") {
        ctx.globalAlpha = t;
        ctx.drawImage(scratch, 0, 0);
      } else if (scene.transition === "slide-left") {
        const x = Math.round((1 - t) * width);
        ctx.drawImage(scratch, x, 0);
      } else if (scene.transition === "wipe") {
        const w = Math.round(t * width);
        ctx.drawImage(scratch, 0, 0, w, height, 0, 0, w, height);
      }
      ctx.restore();
    }
  } else {
    renderSingleScene(ctx, scene, localTime, width, height, cache);
  }

  // Subtle cinema vignette & optional grain
  if (project.showFilmGrain) {
    ctx.save();
    const vig = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.35,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.78
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Clean bottom progress bar
  if (project.showProgressBar) {
    const total = Math.max(getTotalDuration(project.scenes), 0.1);
    const pct = Math.max(0, Math.min(1, timeSec / total));
    const barH = Math.max(3, Math.round(height * 0.005));
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(0, height - barH, width, barH);
    ctx.fillStyle = scene.accentColor || "#E11D48";
    ctx.fillRect(0, height - barH, Math.round(width * pct), barH);
  }
}
