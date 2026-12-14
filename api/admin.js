import { isAdmin, ensureTokens, getHints, setHint, drawnAt, draw, pinsSet, resetPin, send, body } from '../lib/core.js';

// Painel do organizador. Protegido pela variável de ambiente ADMIN_KEY.
// Não mostra os pares, para o organizador poder participar.
export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') return send(res, 405, { erro: 'Use POST' });
    const b = body(req);
    if (!isAdmin(b.key)) return send(res, 401, { erro: 'Senha de organizador incorreta.' });

    if (b.acao === 'sortear') {
      if ((await drawnAt()) && !b.refazer) return send(res, 409, { erro: 'O sorteio já foi feito.' });
      await draw();
    } else if (b.acao === 'dica') {
      await setHint(b.nome, b.dica);
    } else if (b.acao === 'zerarpin') {
      await resetPin(b.nome);
    } else if (b.acao !== 'status') {
      return send(res, 400, { erro: 'Ação desconhecida' });
    }

    const [links, dicas, at, pins] = await Promise.all([ensureTokens(), getHints(), drawnAt(), pinsSet()]);
    send(res, 200, { links, dicas, sorteadoEm: at, comPin: Object.keys(pins) });
  } catch (e) {
    send(res, 500, { erro: e.message });
  }
}
