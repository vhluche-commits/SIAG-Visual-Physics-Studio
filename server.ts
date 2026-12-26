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
    res.json({ status: 'ok', hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/ai/blueprint', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const style = typeof req.body?.style === 'string' ? req.body.style : 'pixel';
    const lockPalette = Boolean(req.body?.lockPalette);

    if (!prompt || prompt.length < 2) {
      res.status(400).json({ error: 'Inserisci un prompt testuale valido per generare il blueprint.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'Chiave Gemini API non configurata sul server. Usa la Sintesi Procedurale locale o configura GEMINI_API_KEY nei Secrets.',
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
          'Sei un Art Director per videogiochi. Trasforma il prompt utente in un blueprint JSON strutturato per un generatore procedurale 2D/3D mantenendo una palette colori coerente e leggibile.',
        input: `Prompt: "${prompt}"\nStile artistico: "${style}"\nRestituisci un blueprint compatto per l'asset di gioco in italiano (nome breve 2-3 parole, archetipo, arma, tratti visivi, proporzioni e 5 colori hex coerenti).`,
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
              archetype: {
                type: 'string',
                enum: ['knight', 'mage', 'drone', 'golem', 'ranger', 'starfighter'],
              },
              weapon: {
                type: 'string',
                enum: ['sword', 'staff', 'blaster', 'hammer', 'twinblade', 'none'],
              },
              hasCape: { type: 'boolean' },
              hasWings: { type: 'boolean' },
              hasHorns: { type: 'boolean' },
              hasVisor: { type: 'boolean' },
              hasFloatingCore: { type: 'boolean' },
              paletteName: { type: 'string' },
              primary: { type: 'string' },
              secondary: { type: 'string' },
              accent: { type: 'string' },
              shadow: { type: 'string' },
              highlight: { type: 'string' },
            },
            required: [
              'name',
              'archetype',
              'weapon',
              'hasCape',
              'hasWings',
              'hasHorns',
              'hasVisor',
              'hasFloatingCore',
              'paletteName',
              'primary',
              'secondary',
              'accent',
              'shadow',
              'highlight',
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
      res.json({ blueprint: parsed, lockPalette });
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
    console.log(`SIAG Visual & Physics Studio listening on http://localhost:${PORT}`);
  });
}

startServer();
