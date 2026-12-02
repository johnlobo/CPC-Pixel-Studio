import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { CPC_MODE_SPECS, CPCVideoMode } from "./src/types";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "20mb" }));

  // The code-server reverse proxy serves this app under /proxy/<port>/. Client
  // fetches now include that prefix (see vite.config.ts base), but whether the
  // outer proxy strips it before forwarding varies, so normalize it here too —
  // API routes below are registered at their plain /api/... paths either way.
  app.use((req, _res, next) => {
    req.url = req.url.replace(/^\/proxy\/\d+/, "");
    next();
  });

  // Initialize Gemini AI Client
  let aiClient: GoogleGenAI | null = null;
  if (process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", geminiAvailable: !!process.env.GEMINI_API_KEY });
  });

  // AI Prompt Enhancement endpoint
  app.post("/api/enhance-prompt", async (req, res) => {
    try {
      const { prompt, graphicType, style, width, height, videoMode } = req.body;
      const requestedMode: CPCVideoMode = videoMode === "Mode1" || videoMode === "Mode2" ? videoMode : "Mode0";
      const modeSpec = CPC_MODE_SPECS[requestedMode];

      if (aiClient) {
        const response = await aiClient.models.generateContent({
          model: "gemini-3.6-flash",
          contents: `You are an expert Amstrad CPC 8-bit game pixel artist. Expand and optimize the following prompt for generating a clean retro game sprite or graphic designed to be downscaled to ${width}x${height} pixels in Amstrad CPC ${modeSpec.label} (max ${modeSpec.maxColors} simultaneous colors): "${prompt}". Graphic Type: ${graphicType}, Style: ${style}. Return ONLY the optimized text prompt without quotes or preamble.`,
        });

        if (response.text) {
          return res.json({ enhancedPrompt: response.text.trim() });
        }
      }
      res.json({ enhancedPrompt: null });
    } catch (err: any) {
      const msg = err?.message || String(err);
      const isQuota = msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
      console.log("Prompt enhancement note: fallback used due to AI request limits");
      res.json({
        enhancedPrompt: null,
        quotaNotice: isQuota ? {
          hasQuotaError: true,
          errorType: "Límite de Cuota en Optimización de Prompts",
          model: "gemini-3.6-flash",
          message: "Se ha sobrepasado la cuota de consumo en el modelo de lenguaje de Gemini.",
          solutionApplied: "Se aplicó el generador de prompts optimizado local con reglas para Amstrad CPC de 8 bits."
        } : null
      });
    }
  });

  // Pollinations.ai image generation (free, no API key required).
  // Its anonymous tier rejects concurrent requests (429) and a single generation
  // can take 20-30s, so we request just ONE real image here; the client fills
  // the remaining candidate slots with the local mock engine.
  async function generateWithPollinations(finalPrompt: string, width: number, height: number) {
    const styledPrompt = `${finalPrompt}, pixel art, 8-bit retro game sprite, flat design, vector icon / sticker style illustration, solid flat color fills only, hard clean edges, absolutely no shading, no gradients, no lighting, no drop shadow, no gloss, no soft blur, no photorealism, no 3D rendering, isolated subject on plain background`;
    const renderSize = 512;
    const seed = Math.floor(Math.random() * 1_000_000);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(styledPrompt)}?width=${renderSize}&height=${renderSize}&seed=${seed}&nologo=true`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    try {
      const imgRes = await fetch(url, { signal: controller.signal });
      if (!imgRes.ok) throw new Error(`Pollinations HTTP ${imgRes.status}`);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const mime = imgRes.headers.get("content-type") || "image/png";
      return [{
        id: `pollinations-${Date.now()}`,
        dataUrl: `data:${mime};base64,${buf.toString("base64")}`,
        promptUsed: finalPrompt,
        width,
        height,
        source: "Pollinations AI",
      }];
    } finally {
      clearTimeout(timeout);
    }
  }

  // AI Image Generation endpoint
  app.post("/api/generate-images", async (req, res) => {
    try {
      const { prompt, advancedPrompt, width, height, provider } = req.body;
      const finalPrompt = advancedPrompt || prompt || "8-bit game sprite";

      if (provider === "pollinations") {
        try {
          const candidates = await generateWithPollinations(finalPrompt, width, height);
          if (candidates.length > 0) {
            return res.json({ candidates, quotaNotice: null });
          }
          return res.json({
            candidates: [],
            quotaNotice: {
              hasQuotaError: true,
              errorType: "Servicio Pollinations no disponible",
              model: "Pollinations AI (Flux)",
              message: "No se pudo contactar el servicio gratuito de generación de imágenes en este momento.",
              solutionApplied: "Se ha conmutado automáticamente al Motor Procedural Retro Local 8-bit."
            }
          });
        } catch (pollErr: any) {
          console.log("[AI Engine] Pollinations request failed:", pollErr?.message || pollErr);
          return res.json({
            candidates: [],
            quotaNotice: {
              hasQuotaError: true,
              errorType: "Error en Pollinations AI",
              model: "Pollinations AI (Flux)",
              message: "Ocurrió un error contactando el servicio gratuito de generación de imágenes.",
              solutionApplied: "Se ha conmutado automáticamente al Motor Procedural Retro Local 8-bit."
            }
          });
        }
      }

      if (!aiClient) {
        return res.json({ candidates: [], fallbackMessage: "Gemini API key not configured, using mock generator" });
      }

      const candidates: any[] = [];
      let quotaNotice: any = null;
      
      // Step 1: Try Gemini Image generation model
      try {
        const response = await aiClient.models.generateContent({
          model: "gemini-3.1-flash-lite-image",
          contents: {
            parts: [
              {
                text: `8-bit retro pixel art game sprite, ${finalPrompt}, isolated subject on pure white background, flat design, vector icon / sticker style illustration, solid flat color fills only, hard clean edges, absolutely no shading, no gradients, no lighting, no drop shadow, no gloss, no soft blur, no photorealism, no 3D rendering, retro computer style.`,
              },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: "1:1",
            },
          },
        });

        if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
            if (part.inlineData?.data) {
              const dataUrl = `data:${part.inlineData.mimeType || "image/png"};base64,${part.inlineData.data}`;
              candidates.push({
                id: `gemini-img-${Date.now()}-${candidates.length}`,
                dataUrl,
                promptUsed: finalPrompt,
                width,
                height,
                source: "Gemini Image AI",
              });
            }
          }
        }
      } catch (geminiErr: any) {
        const msg = geminiErr?.message || String(geminiErr);
        const isQuota = msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
        if (isQuota) {
          quotaNotice = {
            hasQuotaError: true,
            errorType: "Límite de Cuota de Peticiones (HTTP 429)",
            model: "gemini-3.1-flash-lite-image",
            message: "Se ha alcanzado el límite de cuota gratuita o de tokens por minuto del modelo de imagen Gemini.",
            solutionApplied: "Se ha conmutado automáticamente a la generación por vectorización Flash SVG / Motor Procedural Retro 8-bit para ofrecerte los 4 candidatos de sprites de inmediato."
          };
        }
        console.log("[AI Engine] Image model quota notice: checking Flash SVG fallback...");
      }

      // Step 2: If the image model produced 0 candidates (quota-exhausted or otherwise), fall back
      // to asking a text model to write flat SVG shapes directly. Vector markup is flat-fill by
      // construction, so it sidesteps the painterly shading/gradient bias diffusion image models
      // have regardless of prompt wording — a much better source for CPC palette quantization.
      if (candidates.length === 0) {
        try {
          const svgResponse = await aiClient.models.generateContent({
            model: "gemini-3.6-flash",
            contents: `You are an expert 8-bit retro game pixel artist. Create 4 distinct retro pixel art game sprite graphics for the prompt: "${finalPrompt}".
Canvas size: ${width}x${height} pixels.
Format requirements:
1. Return ONLY a valid JSON array of 4 SVG code strings.
2. Each SVG must use crisp pixel-art styling with integer <rect> elements on a ${width}x${height} viewBox grid.
3. CRITICAL: every <rect> element MUST use the exact standard SVG attribute names "width" and "height" (full words, NOT abbreviated as "w"/"h" — those are invalid SVG and will not render). Example of a CORRECT rect: <rect x="2" y="3" width="4" height="2" fill="#FF0000"/>. Do not deviate from this attribute naming under any circumstance.
4. Use authentic 8-bit arcade palette colors (black #000000, white #FFFFFF, bright red #FF0000, lime #00FF00, cyan #00FFFF, yellow #FFFF00, blue #0000FF, magenta #FF00FF, orange #FF7F00, grey #7F7F7F, etc.).
5. Do NOT wrap in markdown codeblocks if possible, or return strictly formatted JSON array: ["<svg viewBox='0 0 ${width} ${height}' ...>...</svg>", ...]`,
          });

          if (svgResponse.text) {
            let jsonText = svgResponse.text.trim();
            if (jsonText.startsWith("```")) {
              jsonText = jsonText.replace(/^```(json)?/, "").replace(/```$/, "").trim();
            }
            const parsed = JSON.parse(jsonText);
            if (Array.isArray(parsed)) {
              parsed.forEach((svgStrRaw: string, idx: number) => {
                if (typeof svgStrRaw === "string" && svgStrRaw.includes("<svg")) {
                  // Defensive normalization: the LLM occasionally hallucinates shorthand "w"/"h"
                  // attributes, which are not valid SVG and silently render as zero-size rects.
                  const svgStr = svgStrRaw
                    .replace(/(\s)w=(["'])/g, "$1width=$2")
                    .replace(/(\s)h=(["'])/g, "$1height=$2");
                  const encoded = encodeURIComponent(svgStr);
                  const dataUrl = `data:image/svg+xml;utf8,${encoded}`;
                  candidates.push({
                    id: `gemini-svg-${Date.now()}-${idx}`,
                    dataUrl,
                    promptUsed: finalPrompt,
                    width,
                    height,
                    source: "Gemini Flash AI (SVG)",
                  });
                }
              });
            }
          }
        } catch (svgErr: any) {
          const msg = svgErr?.message || String(svgErr);
          const isQuota = msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
          if (isQuota && !quotaNotice) {
            quotaNotice = {
              hasQuotaError: true,
              errorType: "Límite de Cuota de API (HTTP 429)",
              model: "gemini-3.6-flash",
              message: "Los modelos de Gemini alcanzaron el límite de llamadas simultáneas o de cuota.",
              solutionApplied: "Se ha conmutado al Motor Procedural Retro Local 8-bit de alta velocidad para garantizar que obtengas los 4 candidatos sin esperar."
            };
          }
          console.log("[AI Engine] Flash SVG fallback deferred to local procedural engine.");
        }
      }

      // If the SVG fallback actually produced real candidates, don't surface the image-model
      // quota notice — the request succeeded via an alternate Gemini model, nothing to warn about.
      if (candidates.length > 0) {
        quotaNotice = null;
      }

      return res.json({ candidates, quotaNotice });
    } catch (err: any) {
      const msg = err?.message || String(err);
      const isQuota = msg.includes("429") || msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED");
      return res.json({
        candidates: [],
        quotaNotice: isQuota ? {
          hasQuotaError: true,
          errorType: "Error de Cuota / Petición Excedida",
          model: "Gemini AI API",
          message: "No se pudo procesar la solicitud con Gemini por límites de la API.",
          solutionApplied: "Conmutado automáticamente al motor procedural retro local."
        } : null
      });
    }
  });

  // Vite middleware for dev / Static files for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CPC Pixel Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
