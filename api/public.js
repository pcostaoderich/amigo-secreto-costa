import { publicEvent, getHints, drawnAt, send } from '../lib/core.js';

// Página pública: evento + mural de dicas. Nunca devolve os pares.
export default async function handler(req, res) {
  try {
    const [dicas, at] = await Promise.all([getHints(), drawnAt()]);
    send(res, 200, { evento: publicEvent(), dicas, sorteado: !!at });
  } catch (e) {
    send(res, 500, { erro: e.message });
  }
}
