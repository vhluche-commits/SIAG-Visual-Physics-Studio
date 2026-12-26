import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      project: 'The Slaughter~out!?',
      engine: 'Godot 4.8 Forward+ PBR',
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Server-side AI helper strictly for PS2 PBR Texture / Decal / Icon material tuning (ZERO 3D mesh generation)
  app.post('/api/ai/pbr-preset', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category : 'texture';

    if (!prompt || prompt.length < 2) {
      res.status(400).json({ error: 'Inserisci una descrizione valida per sintetizzare il materiale PBR PS2.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Chiave Gemini API non configurata sul server. Usa la Sintesi Procedurale PS2 locale o configura GEMINI_API_KEY nei Secrets.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Sei un Technical Artist per il picchiaduro 3D PS2-style "The Slaughter~out!?" su Godot 4.8 Forward+ PBR. Devi mappare un prompt testuale in parametri PBR procedurali (texture tileable, decal arena o icona HUD) con palette bloccata "PS2 Gritty Industrial". Non suggerire mai mesh 3D.',
        input: `Prompt materiale: "${prompt}"\nCategoria richiesta: "${category}"\nScegli il pattern più adatto e calibra roughnessBase (0.1..0.95), metallicBase (0..1), wearAmount (0..1), gritPosterize (0.15..0.85), normalStrength (0.6..2.8), detailScale (2..7) e accentColorKey.`,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: { type: 'string', enum: ['texture', 'decal', 'icon'] },
              pattern: {
                type: 'string',
                enum: [
                  'concrete_grit',
                  'rusted_grate',
                  'bolted_steel',
                  'slaughter_tile',
                  'hazard_stripe',
                  'decal_crater',
                  'decal_oil_rust',
                  'decal_ringout',
                  'icon_guard_break',
                  'icon_jankie_link',
                  'icon_special_sp',
                  'icon_sub_l1',
                ],
              },
              roughnessBase: { type: 'number' },
              metallicBase: { type: 'number' },
              wearAmount: { type: 'number' },
              gritPosterize: { type: 'number' },
              normalStrength: { type: 'number' },
              detailScale: { type: 'integer' },
              accentColorKey: {
                type: 'string',
                enum: ['warningAmber', 'industrialRust', 'terminalCyan', 'oxidizedSteel'],
              },
            },
            required: [
              'name',
              'category',
              'pattern',
              'roughnessBase',
              'metallicBase',
              'wearAmount',
              'gritPosterize',
              'normalStrength',
              'detailScale',
              'accentColorKey',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Risposta vuota dal servizio AI.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({ preset: parsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Errore interno durante la chiamata AI.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SIAG Visual & Physics Studio (Godot 4.8) listening on http://localhost:${PORT}`);
  });
}

startServer();
