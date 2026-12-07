// Total de jogadores com conta. Protegido por ?key= (variável STATS_KEY na Vercel).
import { list, get, del } from '@vercel/blob';

export default async function handler(req, res) {
  const key = process.env.STATS_KEY;
  if (!key || req.query.key !== key) return res.status(401).json({ erro: 'chave' });
  // Remover um registro (teste ou spam): ?apagar=<id>
  if (req.query.apagar) {
    const id = String(req.query.apagar);
    if (!/^[a-f0-9]{24}$/.test(id)) return res.status(400).json({ erro: 'id' });
    await del(`jogadores/${id}.json`);
    return res.status(200).json({ apagado: id });
  }
  const blobs = [];
  let cursor;
  do {
    const r = await list({ prefix: 'jogadores/', cursor, limit: 1000 });
    blobs.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  const agora = Date.now(), dia = 864e5;
  const ult = (n) => blobs.filter((b) => agora - new Date(b.uploadedAt).getTime() < n * dia).length;
  const recentes = blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(0, Number(req.query.n) || 15);
  const detalhes = [];
  for (const b of recentes) {
    try {
      const r = await get(b.pathname, { access: 'private' });
      const txt = r && r.stream ? await new Response(r.stream).text() : '';
      detalhes.push(JSON.parse(txt));
    } catch { detalhes.push({ id: b.pathname, quando: b.uploadedAt }); }
  }
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ total: blobs.length, ultimas24h: ult(1), ultimos7dias: ult(7), ultimos30dias: ult(30), recentes: detalhes });
}
