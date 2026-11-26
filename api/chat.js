/*
 * Fechou — função serverless (Vercel) que usa o Google Gemini para entender
 * o projeto do cliente e escolher produtos SÓ do catálogo/estoque da loja.
 *
 * Opcional: sem a variável GEMINI_API_KEY o site funciona com o motor local.
 * GET  /api/chat  -> { ia: true|false }
 * POST /api/chat  { texto } -> { titulo, mensagem, entendido[], itens[], opcoes[], dicas[], alerta }
 */
const { PRODUTOS } = require('../js/data.js');

const MODELO = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const SKUS = new Set(PRODUTOS.map(p => p.sku));

const catalogo = PRODUTOS.map(p =>
  `${p.sku} | ${p.nome} | R$ ${p.preco.toFixed(2)} | ${p.cat} | estoque ${p.estoque}`
).join('\n');

const INSTRUCOES = `Você é o Fechou, assistente de uma loja de materiais de construção e casa.
O cliente descreve, com as palavras dele, o que quer fazer. Você age como um vendedor experiente:
entende o projeto, aplica o conhecimento técnico (ex.: parede de alvenaria exige bucha e broca de vídea;
drywall exige bucha basculante; chuveiro precisa da voltagem certa) e monta a lista completa.

Regras:
- Use SOMENTE produtos do catálogo abaixo, pelo SKU exato. Nunca invente produtos ou preços.
- Prefira produtos com estoque > 0.
- "itens": o que o cliente precisa levar. Marque "opcional": true para o que ele talvez já tenha em casa (ex.: furadeira).
- "opcoes": use só quando o cliente precisa ESCOLHER entre modelos (ex.: 3 umidificadores). Marque um "recomendado": true.
- "motivo": uma frase curta, em português simples, explicando por que aquele item é necessário.
- "mensagem": uma frase amigável resumindo a solução.
- "entendido": 1 a 4 fatos curtos que você entendeu do pedido (ex.: "60 cm", "parede de alvenaria").
- "alerta": um aviso de segurança curto, se houver (ex.: desligar o disjuntor). Senão, null.
- Se nada do catálogo resolve, devolva "itens": [] e "opcoes": [].
- Responda apenas com o JSON.

Catálogo (SKU | nome | preço | categoria | estoque):
${catalogo}`;

const ESQUEMA = {
  type: 'OBJECT',
  properties: {
    titulo: { type: 'STRING' },
    mensagem: { type: 'STRING' },
    entendido: { type: 'ARRAY', items: { type: 'STRING' } },
    itens: { type: 'ARRAY', items: { type: 'OBJECT', properties: { sku: { type: 'STRING' }, qtd: { type: 'INTEGER' }, motivo: { type: 'STRING' }, opcional: { type: 'BOOLEAN' } }, required: ['sku', 'qtd', 'motivo'] } },
    opcoes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { sku: { type: 'STRING' }, selo: { type: 'STRING' }, recomendado: { type: 'BOOLEAN' } }, required: ['sku', 'selo'] } },
    dicas: { type: 'ARRAY', items: { type: 'STRING' } },
    alerta: { type: 'STRING', nullable: true }
  },
  required: ['mensagem', 'itens']
};

module.exports = async function handler(req, res) {
  const chave = process.env.GEMINI_API_KEY;
  if (req.method === 'GET') return res.status(200).json({ ia: !!chave, modelo: chave ? MODELO : null });
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido' });
  if (!chave) return res.status(503).json({ erro: 'IA não configurada' });

  let corpo = req.body;
  if (typeof corpo === 'string') { try { corpo = JSON.parse(corpo); } catch (e) { corpo = {}; } }
  const texto = String((corpo && corpo.texto) || '').slice(0, 400).trim();
  if (!texto) return res.status(400).json({ erro: 'Texto vazio' });

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODELO)}:generateContent`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCOES }] },
        contents: [{ role: 'user', parts: [{ text: texto }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: ESQUEMA }
      })
    });
    if (!r.ok) return res.status(502).json({ erro: 'Falha na IA', status: r.status });
    const dados = await r.json();
    const bruto = dados?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const j = JSON.parse(bruto);

    // Segurança: só deixa passar SKUs que existem no catálogo da loja.
    const limpaQtd = q => Math.min(20, Math.max(1, parseInt(q, 10) || 1));
    const resposta = {
      projeto: 'ia',
      titulo: String(j.titulo || 'Sua lista').slice(0, 80),
      mensagem: String(j.mensagem || '').slice(0, 300),
      entendido: (j.entendido || []).slice(0, 4).map(s => String(s).slice(0, 60)),
      itens: (j.itens || []).filter(i => SKUS.has(i.sku)).slice(0, 12).map(i => ({ sku: i.sku, qtd: limpaQtd(i.qtd), motivo: String(i.motivo || '').slice(0, 200), opcional: !!i.opcional })),
      opcoes: (j.opcoes || []).filter(o => SKUS.has(o.sku)).slice(0, 4).map(o => ({ sku: o.sku, selo: String(o.selo || '').slice(0, 40), recomendado: !!o.recomendado })),
      dicas: (j.dicas || []).slice(0, 3).map(s => String(s).slice(0, 200)),
      alerta: j.alerta ? String(j.alerta).slice(0, 160) : null
    };
    return res.status(200).json(resposta);
  } catch (e) {
    return res.status(500).json({ erro: 'Erro ao consultar a IA' });
  }
};
