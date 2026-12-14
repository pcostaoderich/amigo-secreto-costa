import { nameFromToken, getHints, setHint, drawnAt, whoDid, markSeen, send, body } from '../lib/core.js';

// Link pessoal: ver a própria dica, salvar dica e (após o sorteio) ver quem tirou.
export default async function handler(req, res) {
  try {
    const b = req.method === 'POST' ? body(req) : {};
    const t = req.method === 'POST' ? b.t : req.query.t;
    const nome = await nameFromToken(t);
    if (!nome) return send(res, 404, { erro: 'Link inválido. Peça um novo para quem organiza.' });

    if (req.method === 'POST') {
      await setHint(nome, b.dica);
      return send(res, 200, { ok: true });
    }
    if (req.method !== 'GET') return send(res, 405, { erro: 'Método não permitido' });

    const [dicas, at] = await Promise.all([getHints(), drawnAt()]);
    const out = { nome, minhaDica: dicas[nome] || '', sorteado: !!at };
    if (at) {
      const tirou = await whoDid(nome);
      await markSeen(nome);
      out.tirou = tirou;
      out.dicaDeQuemTirei = dicas[tirou] || '';
    }
    send(res, 200, out);
  } catch (e) {
    send(res, 500, { erro: e.message });
  }
}
