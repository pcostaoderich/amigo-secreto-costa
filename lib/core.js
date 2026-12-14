import { randomBytes, randomInt, timingSafeEqual, scryptSync } from 'node:crypto';
import { EVENTO } from './config.js';
import { cmd, pipe, toObj } from './db.js';

export const P = EVENTO.participantes;
const K = { hints: 'as:hints', names: 'as:names', tokens: 'as:tokens', pairs: 'as:pairs', at: 'as:drawnAt', pins: 'as:pins', seen: 'as:seen' };
export const MAX = 300;

export function publicEvent() {
  const { nome, data, inicio, troca, local, valor, participantes } = EVENTO;
  return { nome, data, inicio, troca, local, valor, participantes };
}

export async function getHints() {
  const h = toObj(await cmd('HGETALL', K.hints));
  const o = {};
  for (const p of P) o[p] = p in h ? h[p] : (EVENTO.dicasIniciais?.[p] || '');
  return o;
}

export async function setHint(nome, dica) {
  if (!P.includes(nome)) throw new Error('Participante não encontrado');
  await cmd('HSET', K.hints, nome, String(dica || '').trim().slice(0, MAX));
}

export async function drawnAt() {
  return await cmd('GET', K.at);
}

// Um token por participante, criado uma vez e reaproveitado.
export async function ensureTokens() {
  const have = toObj(await cmd('HGETALL', K.names));
  const miss = P.filter(p => !have[p]);
  if (miss.length) {
    await pipe(miss.map(p => ['HSETNX', K.names, p, randomBytes(9).toString('base64url')]));
  }
  const names = toObj(await cmd('HGETALL', K.names));
  await pipe(P.map(p => ['HSET', K.tokens, names[p], p]));
  return P.map(p => ({ nome: p, token: names[p] }));
}

export async function nameFromToken(t) {
  if (!t || typeof t !== 'string' || t.length > 40) return null;
  const n = await cmd('HGET', K.tokens, t);
  return P.includes(n) ? n : null;
}

export async function whoDid(nome) {
  return await cmd('HGET', K.pairs, nome);
}

export async function draw() {
  const bad = (a, b) => a === b || (EVENTO.restricoes || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  for (let t = 0; t < 50000; t++) {
    const r = [...P];
    for (let i = r.length - 1; i > 0; i--) { const j = randomInt(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
    if (P.every((g, i) => !bad(g, r[i]))) {
      await pipe([
        ['DEL', K.pairs],
        ['HSET', K.pairs, ...P.flatMap((g, i) => [g, r[i]])],
        ['SET', K.at, new Date().toISOString()],
      ]);
      return true;
    }
  }
  throw new Error('Não deu para sortear com essas restrições. Tire alguma em lib/config.js.');
}

export function isAdmin(key) {
  const real = process.env.ADMIN_KEY || '';
  if (!real || typeof key !== 'string') return false;
  const a = Buffer.from(key), b = Buffer.from(real);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function send(res, status, obj) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(obj);
}

export function body(req) {
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  return req.body || {};
}

// ---- Autoatendimento: nome + PIN ----
const hashPin = (pin, salt) => scryptSync(String(pin), salt, 32).toString('hex');

export async function pinsSet() {
  return toObj(await cmd('HGETALL', K.pins));
}

export async function resetPin(nome) {
  if (!P.includes(nome)) throw new Error('Participante não encontrado');
  await pipe([['HDEL', K.pins, nome], ['DEL', 'as:fail:' + nome]]);
}

// Devolve { token, novo } ou lança erro com .status
export async function login(nome, pin) {
  const err = (m, status) => Object.assign(new Error(m), { status });
  if (!P.includes(nome)) throw err('Escolha seu nome na lista.', 400);
  if (!/^\d{4,6}$/.test(String(pin || ''))) throw err('O PIN tem que ter de 4 a 6 números.', 400);

  const failKey = 'as:fail:' + nome;
  const fails = Number(await cmd('GET', failKey)) || 0;
  if (fails >= 8) throw err('Muitas tentativas. Espere 15 minutos ou peça para quem organiza zerar seu PIN.', 429);

  let novo = false;
  const salt = randomBytes(12).toString('hex');
  const created = await cmd('HSETNX', K.pins, nome, salt + ':' + hashPin(pin, salt));
  if (created === 1) {
    novo = true;
  } else {
    const [s, h] = String(await cmd('HGET', K.pins, nome)).split(':');
    const a = Buffer.from(hashPin(pin, s), 'hex'), b = Buffer.from(h || '', 'hex');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      await pipe([['INCR', failKey], ['EXPIRE', failKey, 900]]);
      throw err('PIN errado. Esqueceu? Peça para quem organiza zerar.', 401);
    }
    await cmd('DEL', failKey);
  }
  const links = await ensureTokens();
  return { token: links.find(l => l.nome === nome).token, novo };
}

// ---- Conferência do sorteio (não revela pares) ----
export async function checkDraw() {
  const at = await drawnAt();
  if (!at) return { sorteado: false };
  const pairs = toObj(await cmd('HGETALL', K.pairs));
  const givers = Object.keys(pairs), receivers = Object.values(pairs);
  const count = {};
  for (const r of receivers) count[r] = (count[r] || 0) + 1;
  const bad = (a, b) => (EVENTO.restricoes || []).some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const checks = {
    participantes: P.length,
    pares: givers.length,
    todosTiraramAlguem: P.every(p => pairs[p]),
    todosVaoGanharPresente: P.every(p => count[p] >= 1),
    ninguemGanhaDois: Object.values(count).every(n => n === 1),
    ninguemTirouASiMesmo: givers.every(g => pairs[g] !== g),
    restricoesRespeitadas: givers.every(g => !bad(g, pairs[g])),
    soGenteDaLista: givers.every(g => P.includes(g)) && receivers.every(r => P.includes(r)),
  };
  checks.tudoCerto = checks.pares === P.length && Object.entries(checks).every(([k, v]) => typeof v !== 'boolean' || v);
  return { sorteado: true, sorteadoEm: at, ...checks };
}

// ---- Quem já viu o envelope / troca de pares ----
export async function markSeen(nome) {
  await cmd('HSETNX', K.seen, nome, new Date().toISOString());
}
export async function seenList() {
  return toObj(await cmd('HGETALL', K.seen));
}
export async function swapReceivers(a, b) {
  if (!P.includes(a) || !P.includes(b) || a === b) throw new Error('Escolha duas pessoas diferentes da lista.');
  const [ra, rb] = await Promise.all([whoDid(a), whoDid(b)]);
  if (!ra || !rb) throw new Error('O sorteio ainda não foi feito.');
  if (rb === a || ra === b) throw new Error('Essa troca faria alguém tirar a si mesmo.');
  await cmd('HSET', K.pairs, a, rb, b, ra);
  await cmd('HDEL', K.seen, a, b);
}
