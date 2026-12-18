import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" },
  },
});

const STORYBOARD_SCHEMA = {
  type: "object",
  properties: {
    projectTitle: {
      type: "string",
      description: "Concise 2-5 word video project title.",
    },
    scenes: {
      type: "array",
      description: "Ordered sequence of video scenes.",
      items: {
        type: "object",
        properties: {
          kicker: {
            type: "string",
            description: "Short 1-3 word editorial kicker above the headline.",
          },
          headline: {
            type: "string",
            description: "Punchy on-screen display title (3-8 words max).",
          },
          caption: {
            type: "string",
            description: "Supporting subtitle or lower-third copy (6-16 words).",
          },
          narration: {
            type: "string",
            description: "Spoken voiceover line matching the scene duration (10-24 words).",
          },
          durationSec: {
            type: "number",
            description: "Scene duration in seconds between 3 and 8.",
          },
          motion: {
            type: "string",
            enum: ["zoom-in", "zoom-out", "pan-left", "pan-right", "kinetic-type"],
            description: "Camera motion preset for this scene.",
          },
          transition: {
            type: "string",
            enum: ["crossfade", "slide-left", "wipe", "cut"],
            description: "Transition into this scene.",
          },
          layout: {
            type: "string",
            enum: ["editorial-lower", "centered-title", "split-kicker", "minimal-quote"],
            description: "Typography composition layout on screen.",
          },
          accentColor: {
            type: "string",
            description: "Hex color for subtle typographic highlight, e.g. #E11D48 or #F59E0B or #38BDF8.",
          },
          backdropPreset: {
            type: "string",
            enum: ["architecture", "horizon", "optics", "charcoal-grid", "deep-slate", "warm-noir"],
            description: "Visual backdrop choice matching the scene mood.",
          },
        },
        required: [
          "kicker",
          "headline",
          "caption",
          "narration",
          "durationSec",
          "motion",
          "transition",
          "layout",
          "accentColor",
          "backdropPreset",
        ],
      },
    },
  },
  required: ["projectTitle", "scenes"],
};

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("api_key_invalid") || lower.includes("permission_denied") || lower.includes("403") || lower.includes("api key")) {
    return {
      status: 403,
      message: "Gemini API key is missing or invalid. Check your key in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message: "Rate limit reached on the Gemini API. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message: raw || "Failed to process Gemini request.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/storyboard", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate AI storyboards.",
      });
      return;
    }

    const { topic, style = "Editorial", sceneCount = 4, aspectRatio = "16:9" } = req.body ?? {};
    if (!topic || typeof topic !== "string" || !topic.trim()) {
      res.status(400).json({ error: "Please enter a topic, script, or brief for your video." });
      return;
    }

    const clampedCount = Math.min(Math.max(Number(sceneCount) || 4, 2), 8);

    try {
      const interaction = await ai.interactions.create({
        model: "gemini-4-hydrogen",
        system_instruction:
          "You are an experienced film director and motion graphics editor. Turn the user's topic or notes into a crisp, high-retention multi-scene storyboard. Keep on-screen headlines punchy and legible (never verbose), pair each scene with natural spoken narration that fits its duration, and vary camera motion, typography layout, and backdropPreset across consecutive scenes so the video feels dynamically edited.",
        input: `Create a ${clampedCount}-scene video storyboard in a ${style} style formatted for ${aspectRatio} aspect ratio.\n\nTopic / Brief:\n${topic.trim()}`,
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: STORYBOARD_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "No storyboard output was returned by Gemini." });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post("/api/tts", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(403).json({
        error: "GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate voiceovers.",
      });
      return;
    }

    const { text, voice = "Kore", style = "Calm, articulate documentary narrator" } = req.body ?? {};
    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ error: "Narration text is required." });
      return;
    }

    const allowedVoices = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);
    const selectedVoice = allowedVoices.has(voice) ? voice : "Kore";

    try {
      const interaction = await audioAi.interactions.create({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: text.trim().slice(0, 800),
            annotations: [
              {
                type: "speech_metadata",
                style: String(style).slice(0, 120),
              },
            ],
          },
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: "en-US",
              voice: selectedVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: "No audio returned by TTS model." });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || "audio/wav",
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV === "production") {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Framecraft studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
