import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { Buffer } from 'node:buffer';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Dev-only middleware plugin for testing Azure AI Speech in /test-tts.
 * Keeps Azure API credentials securely in the Node.js dev environment.
 */
function azureTtsDevPlugin() {
  return {
    name: 'azure-tts-dev-plugin',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // Dev-only archived Azure audio status & streaming for /test-audio A/B comparisons
        if (req.url?.startsWith('/api/dev-archive/status')) {
          const archiveDir = path.join(server.config.root, 'archive', 'audio', 'azure-jenny-v1', 'lasa');
          let count = 0;
          try {
            if (fs.existsSync(archiveDir)) {
              count = fs.readdirSync(archiveDir).filter((f) => f.endsWith('.mp3')).length;
            }
          } catch { /* ignore */ }
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ available: count > 0, count }));
          return;
        }

        if (req.url?.startsWith('/api/dev-archive/azure/')) {
          const rawName = decodeURIComponent(req.url.slice('/api/dev-archive/azure/'.length).split('?')[0]);
          if (!/^lasa\d{3}_[a-z0-9_]+\.mp3$/i.test(rawName)) {
            res.statusCode = 400;
            res.end('Invalid filename');
            return;
          }
          const filePath = path.join(server.config.root, 'archive', 'audio', 'azure-jenny-v1', 'lasa', rawName);
          if (!fs.existsSync(filePath)) {
            res.statusCode = 404;
            res.end('Archived Azure clip not found');
            return;
          }
          const buf = fs.readFileSync(filePath);
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Content-Length', buf.byteLength);
          res.setHeader('Cache-Control', 'no-store');
          res.end(buf);
          return;
        }

        if (req.url?.startsWith('/api/dev-archive/before/')) {
          const rest = decodeURIComponent(req.url.slice('/api/dev-archive/before/'.length).split('?')[0]);
          const parts = rest.split('/');
          const voiceKey = parts[0] || '';
          const rawName = parts[1] || '';
          if (!['jenny', 'eric', 'matilda', 'brian'].includes(voiceKey) || !/^lasa\d{3}_[a-z0-9_]+\.mp3$/i.test(rawName)) {
            res.statusCode = 400;
            res.end('Invalid voice or filename');
            return;
          }
          const filePath = voiceKey === 'jenny'
            ? path.join(server.config.root, 'archive', 'audio', 'azure-jenny-v1', 'lasa', rawName)
            : path.join(server.config.root, 'archive', 'audio', 'elevenlabs-turbo-v2-ipa', voiceKey, rawName);
          if (!fs.existsSync(filePath)) {
            res.statusCode = 404;
            res.end('Archived before clip not found');
            return;
          }
          const buf = fs.readFileSync(filePath);
          res.setHeader('Content-Type', 'audio/mpeg');
          res.setHeader('Content-Length', buf.byteLength);
          res.setHeader('Cache-Control', 'no-store');
          res.end(buf);
          return;
        }

        // Status endpoint: reports if key & region are set without exposing key value
        if (req.url?.startsWith('/api/dev-tts/status')) {
          const env = loadEnv(server.config.mode, server.config.root, '');
          const hasKey = Boolean(env.AZURE_SPEECH_KEY);
          const region = env.AZURE_SPEECH_REGION || 'not set';
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ configured: hasKey, region }));
          return;
        }

        // Audio synthesis endpoint
        if (req.url?.startsWith('/api/dev-tts/azure') && req.method === 'POST') {
          try {
            const env = loadEnv(server.config.mode, server.config.root, '');
            const key = env.AZURE_SPEECH_KEY;
            const region = env.AZURE_SPEECH_REGION;

            if (!key || !region) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'AZURE_SPEECH_KEY or AZURE_SPEECH_REGION not configured in .env.local' }));
              return;
            }

            const buffers = [];
            for await (const chunk of req) {
              buffers.push(chunk);
            }
            const body = JSON.parse(Buffer.concat(buffers).toString());
            const { text, voice = 'en-US-JennyNeural', rate = '0%', pitch = '0%' } = body;

            // Construct standard SSML for Azure Neural TTS
            const ssml = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <voice name="${voice}">
    <prosody rate="${rate}" pitch="${pitch}">
      ${text}
    </prosody>
  </voice>
</speak>`.trim();

            const azureUrl = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
            const azureRes = await fetch(azureUrl, {
              method: 'POST',
              headers: {
                'Ocp-Apim-Subscription-Key': key,
                'Content-Type': 'application/ssml+xml',
                'X-Microsoft-OutputFormat': 'audio-16khz-128kbitrate-mono-mp3',
                'User-Agent': 'DuoclongoDevTest'
              },
              body: ssml
            });

            if (!azureRes.ok) {
              const errText = await azureRes.text();
              res.statusCode = azureRes.status;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: `Azure Speech error: ${azureRes.status}`, details: errText }));
              return;
            }

            const arrayBuffer = await azureRes.arrayBuffer();
            res.setHeader('Content-Type', 'audio/mpeg');
            res.setHeader('Content-Length', arrayBuffer.byteLength);
            res.end(Buffer.from(arrayBuffer));
          } catch (err) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
          return;
        }

        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), azureTtsDevPlugin()]
});
