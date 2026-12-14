import { isAdmin, ensureTokens, getHints, setHint, drawnAt, draw, pinsSet, resetPin, whoDid, P, send, body } from '../lib/core.js';

// Painel do organizador. Protegido pela variável de ambiente ADMIN_KEY.
// Não mostra os pares, para o organizador poder participar.
export default async function handler(req, res) {
  try {
    const b = req.method === 'GET' ? req.query : body(req);
    if (!isAdmin(b.key)) return send(res, 401, { erro: 'Senha de organizador incorreta.' });

    // Ver quem alguém tirou (só organizador). GET ?key=...&ver=Nome1,Nome2 ou POST {acao:'ver', nomes:[...]}
    if (b.ver || b.acao === 'ver') {
      const nomes = (Array.isArray(b.nomes) ? b.nomes : String(b.ver || '').split(',')).map(s => s.trim()).filter(n => P.includes(n));
      const out = {};
      for (const n of nomes) out[n] = await whoDid(n);
      return send(res, 200, { tirou: out });
    }
    if (req.method !== 'POST') return send(res, 405, { erro: 'Use POST' });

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
