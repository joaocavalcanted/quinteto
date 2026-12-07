// Registra (ou atualiza) um jogador. Um arquivo por id no Vercel Blob privado: sem banco de dados.
import { put } from '@vercel/blob';

const ID = /^[a-f0-9]{24}$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'método' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } }
  const id = b && String(b.id || '');
  const nome = b && String(b.nome || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  if (!ID.test(id) || nome.length < 2) return res.status(400).json({ erro: 'dados' });
  const criado = Number(b.criado) > 1.7e12 && Number(b.criado) <= Date.now() + 6e4 ? Number(b.criado) : Date.now();
  const registro = { id, nome, criado, ultimo: Date.now(), pais: req.headers['x-vercel-ip-country'] || '', cidade: decodeURIComponent(req.headers['x-vercel-ip-city'] || '') };
  try {
    await put(`jogadores/${id}.json`, JSON.stringify(registro), {
      access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json'
    });
  } catch (e) {
    return res.status(500).json({ erro: 'armazenamento' });
  }
  return res.status(200).json({ ok: true });
}
