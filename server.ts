import http from 'http';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/explain', async (req, res) => {
    try {
      const { query, question, language = 'english', context } = req.body ?? {};
      const promptInput = typeof question === 'string' ? question.trim() : '';
      const promqlInput = typeof query === 'string' ? query.trim() : '';

      if (!promptInput && !promqlInput) {
        res.status(400).json({ error: 'Provide a PromQL query or observability question.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Secrets. Add it to use live AI explanations.',
        });
        return;
      }

      const langInstruction =
        language === 'tanglish'
          ? 'Respond in clear, friendly Tanglish (conversational Tamil mixed with English technical terms like in a Keycloak monitoring KT session), keeping PromQL and metric names exact.'
          : 'Respond in crisp, simple engineering English suitable for a DevOps / SRE engineer.';

      const systemInstruction = [
        'You are a senior Keycloak SRE and Prometheus/Grafana observability educator inside Keycloak Observability Lab.',
        langInstruction,
        'Strict accuracy rules:',
        '- Do NOT invent metric names or claim every metric exists in every Keycloak version.',
        '- Clearly distinguish standard Prometheus metrics (`up`), Micrometer HTTP/JVM metrics (`http_server_requests_seconds_count`, `http_server_requests_seconds_bucket`, `jvm_memory_used_bytes`, `jvm_memory_max_bytes`, `jvm_gc_pause_seconds_sum`, `jvm_gc_pause_seconds_count`), Agroal pool metrics (`agroal_active_count`, `agroal_available_count`, `agroal_awaiting_count`), and vendor/configuration-dependent metrics (`jvm_gc_overhead`, `vendor_cluster_size`, `vendor_cache_manager_default_*`).',
        '- Remind users when `KC_METRICS_ENABLED=true` and `KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true` are required.',
        '- Keep the response concise (under 180 words), practical, and focused on what the query computes, what spikes/drops mean, and what to check next.',
      ].join('\n');

      const userPrompt = [
        promqlInput ? `PromQL Query:\n\`\`\`promql\n${promqlInput}\n\`\`\`` : '',
        context ? `Lab Simulation Context:\n${String(context).slice(0, 600)}` : '',
        promptInput ? `Question:\n${promptInput.slice(0, 600)}` : 'Explain this PromQL query step by step and what production issue it helps diagnose.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: userPrompt,
        config: {
          systemInstruction,
        },
      });

      res.json({
        explanation: response.text ?? 'No explanation returned.',
        model: 'gemini-3.1-flash-lite',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate AI explanation.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: { server: httpServer },
        hmr: disableHmr ? false : { server: httpServer },
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed) {
            next();
            return;
          }
          const patched = transformed.code
            .replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR WebSocket disabled via DISABLE_HMR */'
            )
            .replace(
              'setupForwardConsoleHandler(transport, forwardConsole);',
              ''
            );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Keycloak Observability Lab listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
