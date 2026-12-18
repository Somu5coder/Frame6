import { ASPECT_DIMENSIONS } from "../data/presets";
import type { ExportedVideo, VideoProject } from "../types/studio";
import {
  getTotalDuration,
  ImageCache,
  preloadProjectImages,
  renderProjectFrame,
} from "./videoRenderer";

function pickSupportedMimeType(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: "video/mp4;codecs=avc1,mp4a.40.2", extension: "mp4" },
    { mimeType: "video/mp4", extension: "mp4" },
    { mimeType: "video/webm;codecs=vp9,opus", extension: "webm" },
    { mimeType: "video/webm;codecs=vp8,opus", extension: "webm" },
    { mimeType: "video/webm", extension: "webm" },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: "video/webm", extension: "webm" };
}

async function decodeDataUrl(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
  try {
    const resp = await fetch(url);
    const arr = await resp.arrayBuffer();
    return await ctx.decodeAudioData(arr);
  } catch {
    return null;
  }
}

export async function exportProjectVideo(
  project: VideoProject,
  cache: ImageCache,
  onProgress: (pct: number) => void
): Promise<ExportedVideo> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording is not supported in this browser.");
  }

  await preloadProjectImages(project.scenes, cache);

  const dims = ASPECT_DIMENSIONS[project.aspectRatio];
  const offscreen = document.createElement("canvas");
  offscreen.width = dims.width;
  offscreen.height = dims.height;
  const ctx = offscreen.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context for video export.");
  }

  // Render first frame for thumbnail
  renderProjectFrame(ctx, project, 0.6, dims.width, dims.height, cache);
  const thumbnailUrl = offscreen.toDataURL("image/jpeg", 0.8);

  const totalSec = getTotalDuration(project.scenes);
  const fps = 30;
  const videoStream = offscreen.captureStream(fps);

  // Mix scene voiceovers + optional background audio into MediaStreamDestination
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  const activeSources: AudioBufferSourceNode[] = [];

  // Schedule scene narration voiceovers
  let sceneOffset = 0;
  for (const scene of project.scenes) {
    if (scene.voiceoverDataUrl) {
      const buf = await decodeDataUrl(audioCtx, scene.voiceoverDataUrl);
      if (buf) {
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const gain = audioCtx.createGain();
        gain.gain.value = 1.0;
        src.connect(gain);
        gain.connect(dest);
        src.start(audioCtx.currentTime + sceneOffset + 0.15);
        activeSources.push(src);
      }
    }
    sceneOffset += Math.max(0.5, scene.durationSec);
  }

  // Schedule background music track if provided
  if (project.bgAudioUrl) {
    const bgBuf = await decodeDataUrl(audioCtx, project.bgAudioUrl);
    if (bgBuf) {
      const bgSrc = audioCtx.createBufferSource();
      bgSrc.buffer = bgBuf;
      bgSrc.loop = true;
      const bgGain = audioCtx.createGain();
      bgGain.gain.value = Math.max(0, Math.min(1, project.bgAudioVolume));
      bgSrc.connect(bgGain);
      bgGain.connect(dest);
      bgSrc.start(audioCtx.currentTime);
      bgSrc.stop(audioCtx.currentTime + totalSec + 0.25);
      activeSources.push(bgSrc);
    }
  }

  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const { mimeType, extension } = pickSupportedMimeType();
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 5_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error("MediaRecorder encountered an error during export."));
    };
  });

  recorder.start(250);

  const startMs = performance.now();
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const clamped = Math.min(totalSec, elapsedSec);
      renderProjectFrame(ctx, project, clamped, dims.width, dims.height, cache);
      onProgress(Math.min(99, Math.round((clamped / Math.max(totalSec, 0.1)) * 100)));

      if (elapsedSec < totalSec) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

  recorder.stop();
  const blob = await stopped;

  for (const s of activeSources) {
    try {
      s.stop();
    } catch {
      // already stopped
    }
  }
  await audioCtx.close().catch(() => {});
  onProgress(100);

  const url = URL.createObjectURL(blob);
  return {
    id: `exp_${Date.now()}`,
    title: project.title || "Untitled Video",
    url,
    mimeType,
    extension,
    aspectRatio: project.aspectRatio,
    durationSec: totalSec,
    sizeBytes: blob.size,
    createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    thumbnailUrl,
  };
}
