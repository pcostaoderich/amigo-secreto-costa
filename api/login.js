import { login, send, body } from '../lib/core.js';

// Autoatendimento: escolhe o nome e digita o PIN (no 1º acesso, cria o PIN).
export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return send(res, 405, { erro: 'Use POST' });
    const b = body(req);
    send(res, 200, await login(b.nome, b.pin));
  } catch (e) {
    send(res, e.status || 500, { erro: e.message });
  }
}
