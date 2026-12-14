// Upstash Redis pela API REST (sem dependências).
// A integração da Vercel cria KV_REST_API_URL / KV_REST_API_TOKEN
// (ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN).
function creds() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error('Banco não configurado: conecte o Upstash Redis no projeto da Vercel.');
  return { url: url.replace(/\/$/, ''), token };
}

async function call(path, body) {
  const { url, token } = creds();
  const r = await fetch(url + path, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j;
}

export async function cmd(...args) {
  return (await call('', args)).result;
}

export async function pipe(cmds) {
  if (!cmds.length) return [];
  const out = await call('/pipeline', cmds);
  return out.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

export const toObj = arr => {
  const o = {};
  for (let i = 0; i < (arr || []).length; i += 2) o[arr[i]] = arr[i + 1];
  return o;
};
