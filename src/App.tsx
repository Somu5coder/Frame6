import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DirectorSidebar } from "./components/DirectorSidebar";
import { ExportsView } from "./components/ExportsView";
import { StagePreview } from "./components/StagePreview";
import { TemplatesView } from "./components/TemplatesView";
import { TimelineStrip } from "./components/TimelineStrip";
import { StudioView, TopBar } from "./components/TopBar";
import {
  ASPECT_DIMENSIONS,
  createSceneId,
  DEFAULT_SCENES,
} from "./data/presets";
import { exportProjectVideo } from "./lib/videoExporter";
import {
  getSceneAtTime,
  getTotalDuration,
  ImageCache,
  preloadProjectImages,
  renderProjectFrame,
} from "./lib/videoRenderer";
import type {
  AspectRatio,
  ExportedVideo,
  VideoProject,
  VideoScene,
  VideoTemplate,
} from "./types/studio";

export default function App() {
  const [activeView, setActiveView] = useState<StudioView>("studio");
  const [project, setProject] = useState<VideoProject>({
    title: "Light & Structure",
    aspectRatio: "16:9",
    voice: "Kore",
    showProgressBar: true,
    showFilmGrain: true,
    bgAudioVolume: 0.35,
    scenes: DEFAULT_SCENES,
  });

  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    DEFAULT_SCENES[0].id
  );
  const [currentTime, setCurrentTime] = useState<number>(0.8);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const [isGeneratingBoard, setIsGeneratingBoard] = useState<boolean>(false);
  const [generatingVoiceSceneId, setGeneratingVoiceSceneId] = useState<
    string | null
  >(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportsList, setExportsList] = useState<ExportedVideo[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef<ImageCache>(new Map());
  const timeRef = useRef<number>(currentTime);
  const lastPlayedSceneIdRef = useRef<string | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);

  const totalDuration = useMemo(
    () => getTotalDuration(project.scenes),
    [project.scenes]
  );

  // Keep timeRef synchronized
  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

  // Preload images whenever scenes change
  useEffect(() => {
    let active = true;
    preloadProjectImages(project.scenes, imageCacheRef.current).then(() => {
      if (!active) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dims = ASPECT_DIMENSIONS[project.aspectRatio];
        renderProjectFrame(
          ctx,
          project,
          timeRef.current,
          dims.width,
          dims.height,
          imageCacheRef.current
        );
      }
    });
    return () => {
      active = false;
    };
  }, [project]);

  // Render single frame on state changes when paused
  useEffect(() => {
    if (isPlaying || activeView !== "studio") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dims = ASPECT_DIMENSIONS[project.aspectRatio];
    renderProjectFrame(
      ctx,
      project,
      currentTime,
      dims.width,
      dims.height,
      imageCacheRef.current
    );
  }, [project, currentTime, isPlaying, activeView]);

  const stopAllAudio = useCallback(() => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current = null;
    }
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
    }
    lastPlayedSceneIdRef.current = null;
  }, []);

  // Playback loop (canvas + synced voiceover + background track)
  useEffect(() => {
    if (!isPlaying || activeView !== "studio") {
      stopAllAudio();
      return;
    }

    if (project.bgAudioUrl && !isMuted) {
      if (!bgAudioRef.current || bgAudioRef.current.src !== project.bgAudioUrl) {
        bgAudioRef.current = new Audio(project.bgAudioUrl);
        bgAudioRef.current.loop = true;
      }
      bgAudioRef.current.volume = project.bgAudioVolume;
      bgAudioRef.current.currentTime = timeRef.current % Math.max(1, totalDuration);
      bgAudioRef.current.play().catch(() => {});
    }

    let rafId = 0;
    let lastTick = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;

      let nextTime = timeRef.current + dt;
      if (nextTime >= totalDuration) {
        nextTime = 0;
        lastPlayedSceneIdRef.current = null;
      }
      timeRef.current = nextTime;
      setCurrentTime(nextTime);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        const dims = ASPECT_DIMENSIONS[project.aspectRatio];
        renderProjectFrame(
          ctx,
          project,
          nextTime,
          dims.width,
          dims.height,
          imageCacheRef.current
        );
      }

      // Trigger scene voiceover when entering a scene
      const info = getSceneAtTime(project.scenes, nextTime);
      if (info && info.scene.id !== lastPlayedSceneIdRef.current) {
        lastPlayedSceneIdRef.current = info.scene.id;
        setSelectedSceneId(info.scene.id);
        if (voiceAudioRef.current) {
          voiceAudioRef.current.pause();
          voiceAudioRef.current = null;
        }
        if (info.scene.voiceoverDataUrl && !isMuted) {
          const audio = new Audio(info.scene.voiceoverDataUrl);
          voiceAudioRef.current = audio;
          audio.play().catch(() => {});
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      stopAllAudio();
    };
  }, [isPlaying, activeView, project, totalDuration, isMuted, stopAllAudio]);

  const handleUpdateProject = useCallback((patch: Partial<VideoProject>) => {
    setProject((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateScene = useCallback(
    (id: string, patch: Partial<VideoScene>) => {
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },
    []
  );

  const handleAddScene = useCallback(() => {
    const newId = createSceneId();
    const newScene: VideoScene = {
      id: newId,
      kicker: `0${project.scenes.length + 1}. New Beat`,
      headline: "Write Your Next Scene",
      caption: "Edit this text or upload a custom photo in the Scene Editor.",
      narration: "Write your next voiceover line here.",
      durationSec: 4,
      motion: "zoom-in",
      transition: "crossfade",
      layout: "editorial-lower",
      accentColor: "#E11D48",
      backdropPreset: "charcoal-grid",
    };
    setProject((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setSelectedSceneId(newId);
  }, [project.scenes.length]);

  const handleDeleteScene = useCallback(
    (id: string) => {
      setProject((prev) => {
        if (prev.scenes.length <= 1) return prev;
        const remaining = prev.scenes.filter((s) => s.id !== id);
        if (selectedSceneId === id && remaining[0]) {
          setSelectedSceneId(remaining[0].id);
        }
        return { ...prev, scenes: remaining };
      });
    },
    [selectedSceneId]
  );

  const handleMoveScene = useCallback((id: string, dir: -1 | 1) => {
    setProject((prev) => {
      const idx = prev.scenes.findIndex((s) => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.scenes.length) return prev;
      const copy = [...prev.scenes];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, scenes: copy };
    });
  }, []);

  const handleGenerateStoryboard = useCallback(
    async (topic: string, style: string, sceneCount: number) => {
      setErrorBanner(null);
      setIsGeneratingBoard(true);
      setIsPlaying(false);

      try {
        const res = await fetch("/api/storyboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic,
            style,
            sceneCount,
            aspectRatio: project.aspectRatio,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to generate storyboard.");
        }

        const nextScenes: VideoScene[] = (data.scenes || []).map(
          (item: Omit<VideoScene, "id">) => ({
            ...item,
            id: createSceneId(),
            durationSec: Math.min(10, Math.max(2.5, Number(item.durationSec) || 4)),
          })
        );

        if (nextScenes.length === 0) {
          throw new Error("Storyboard contained no scenes.");
        }

        setProject((prev) => ({
          ...prev,
          title: data.projectTitle || prev.title,
          scenes: nextScenes,
        }));
        setSelectedSceneId(nextScenes[0].id);
        setCurrentTime(0.6);
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Could not generate storyboard."
        );
      } finally {
        setIsGeneratingBoard(false);
      }
    },
    [project.aspectRatio]
  );

  const synthesizeSingleScene = useCallback(
    async (scene: VideoScene): Promise<string> => {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: scene.narration || scene.headline,
          voice: project.voice,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Voiceover synthesis failed.");
      }
      return `data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`;
    },
    [project.voice]
  );

  const handleGenerateSceneVoiceover = useCallback(
    async (sceneId: string) => {
      const target = project.scenes.find((s) => s.id === sceneId);
      if (!target) return;
      setErrorBanner(null);
      setGeneratingVoiceSceneId(sceneId);
      try {
        const dataUrl = await synthesizeSingleScene(target);
        handleUpdateScene(sceneId, { voiceoverDataUrl: dataUrl });
      } catch (err) {
        setErrorBanner(
          err instanceof Error ? err.message : "Voiceover generation failed."
        );
      } finally {
        setGeneratingVoiceSceneId(null);
      }
    },
    [project.scenes, synthesizeSingleScene, handleUpdateScene]
  );

  const handleGenerateAllVoiceovers = useCallback(async () => {
    setErrorBanner(null);
    setGeneratingVoiceSceneId("ALL");
    try {
      for (const scene of project.scenes) {
        const dataUrl = await synthesizeSingleScene(scene);
        handleUpdateScene(scene.id, { voiceoverDataUrl: dataUrl });
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Voiceover generation failed."
      );
    } finally {
      setGeneratingVoiceSceneId(null);
    }
  }, [project.scenes, synthesizeSingleScene, handleUpdateScene]);

  const handleExportVideo = useCallback(async () => {
    if (isExporting) return;
    setErrorBanner(null);
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress(0);

    try {
      const exported = await exportProjectVideo(
        project,
        imageCacheRef.current,
        setExportProgress
      );
      setExportsList((prev) => [exported, ...prev]);
      setActiveView("exports");
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Video export failed."
      );
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  }, [isExporting, project]);

  const handleLoadTemplate = useCallback((tpl: VideoTemplate) => {
    const clonedScenes: VideoScene[] = tpl.scenes.map((s) => ({
      ...s,
      id: createSceneId(),
    }));
    setProject((prev) => ({
      ...prev,
      title: tpl.title,
      aspectRatio: tpl.aspectRatio,
      scenes: clonedScenes,
    }));
    setSelectedSceneId(clonedScenes[0].id);
    setCurrentTime(0.6);
    setIsPlaying(false);
    setActiveView("studio");
  }, []);

  const handleSeek = useCallback(
    (timeSec: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, timeSec));
      timeRef.current = clamped;
      setCurrentTime(clamped);
      lastPlayedSceneIdRef.current = null;
      const info = getSceneAtTime(project.scenes, clamped);
      if (info) {
        setSelectedSceneId(info.scene.id);
      }
    },
    [project.scenes, totalDuration]
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0C0E] text-[#F4F4F5] overflow-hidden">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        exportCount={exportsList.length}
        isExporting={isExporting}
        exportProgress={exportProgress}
        onExportVideo={handleExportVideo}
      />

      {activeView === "studio" && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <DirectorSidebar
            project={project}
            selectedSceneId={selectedSceneId}
            onSelectScene={(id) => {
              setSelectedSceneId(id);
              let t = 0;
              for (const s of project.scenes) {
                if (s.id === id) break;
                t += Math.max(0.5, s.durationSec);
              }
              handleSeek(t + 0.5);
            }}
            onUpdateProject={handleUpdateProject}
            onUpdateScene={handleUpdateScene}
            onAddScene={handleAddScene}
            onDeleteScene={handleDeleteScene}
            onMoveScene={handleMoveScene}
            onGenerateStoryboard={handleGenerateStoryboard}
            isGeneratingBoard={isGeneratingBoard}
            onGenerateSceneVoiceover={handleGenerateSceneVoiceover}
            onGenerateAllVoiceovers={handleGenerateAllVoiceovers}
            generatingVoiceSceneId={generatingVoiceSceneId}
            errorBanner={errorBanner}
            onClearError={() => setErrorBanner(null)}
          />

          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <StagePreview
              canvasRef={canvasRef}
              project={project}
              currentTime={currentTime}
              totalDuration={totalDuration}
              isPlaying={isPlaying}
              isMuted={isMuted}
              onTogglePlay={() => setIsPlaying((p) => !p)}
              onRestart={() => {
                handleSeek(0);
                setIsPlaying(true);
              }}
              onToggleMute={() => setIsMuted((m) => !m)}
              onChangeAspectRatio={(aspectRatio: AspectRatio) =>
                handleUpdateProject({ aspectRatio })
              }
              onUpdateProject={handleUpdateProject}
            />

            <TimelineStrip
              scenes={project.scenes}
              selectedSceneId={selectedSceneId}
              currentTime={currentTime}
              totalDuration={totalDuration}
              onSelectScene={setSelectedSceneId}
              onSeek={handleSeek}
              onAddScene={handleAddScene}
            />
          </div>
        </div>
      )}

      {activeView === "templates" && (
        <TemplatesView onLoadTemplate={handleLoadTemplate} />
      )}

      {activeView === "exports" && (
        <ExportsView
          exportsList={exportsList}
          onBackToStudio={() => setActiveView("studio")}
        />
      )}
    </div>
  );
}
