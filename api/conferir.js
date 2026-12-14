import { checkDraw, send } from '../lib/core.js';

// Confere o sorteio sem mostrar quem tirou quem.
export default async function handler(req, res) {
  try {
    send(res, 200, await checkDraw());
  } catch (e) {
    send(res, 500, { erro: e.message });
  }
}
