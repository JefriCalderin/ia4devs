import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { ragService } from './rag/ragService.js';
import { openaiService } from './ai/openaiClient.js';
import { apiRouter } from './routes/api.js';
import { webhookRouter } from './routes/webhook.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static web interface
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api', apiRouter);
app.use('/api/webhook', webhookRouter);

// Fallback to index.html for frontend
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  } else {
    res.status(404).json({ error: 'Endpoint not found' });
  }
});

/**
 * Listens on a port with automatic fallback if EADDRINUSE occurs.
 */
function listenWithFallback(initialPort, host = '0.0.0.0', maxRetries = 10) {
  return new Promise((resolve, reject) => {
    let currentPort = Number(initialPort);
    let retries = 0;

    function tryListen() {
      const server = app.listen(currentPort, host);

      server.on('listening', () => {
        resolve({ server, port: currentPort });
      });

      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE' && retries < maxRetries) {
          console.warn(`[Server] Puerto ${currentPort} en uso. Intentando automáticamente en el puerto ${currentPort + 1}...`);
          retries++;
          currentPort++;
          setTimeout(tryListen, 150);
        } else {
          reject(err);
        }
      });
    }

    tryListen();
  });
}

// Bootstrap server
async function startServer() {
  try {
    console.log('='.repeat(60));
    console.log('  Riwi Language Academy - AI Customer Service RAG System');
    console.log('='.repeat(60));

    // Initialize RAG knowledge base
    await ragService.initialize(openaiService.client);

    const { server, port } = await listenWithFallback(config.port, '0.0.0.0');

    console.log(`[Server] Aplicación ejecutándose en http://localhost:${port}`);
    console.log(`[Server] Web Form & Chat UI: http://localhost:${port}`);
    console.log(`[Server] REST API Endpoint:   http://localhost:${port}/api/chat`);
    console.log(`[Server] n8n Webhook Endpoint: http://localhost:${port}/api/webhook/query`);
    console.log(`[Server] Metrics Endpoint:    http://localhost:${port}/api/metrics`);
    console.log(`[Server] AI Provider:         ${config.aiProvider.toUpperCase()} (${config.aiProvider === 'gemini' ? config.geminiModel : config.openaiModel})`);
    console.log(`[Server] Entorno:             ${config.nodeEnv}`);
    console.log('='.repeat(60));

    return server;
  } catch (error) {
    console.error('[Server] Fatal initialization error:', error);
    process.exit(1);
  }
}

const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);

if (isMainModule) {
  startServer();
}

export { app, startServer };
