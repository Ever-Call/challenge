/* Fechou — interface do MVP (HTML + CSS + JavaScript puro, sem build). */
(function () {
  'use strict';
  const E = window.FechouEngine;
  const { LOJA } = window.FECHOU_DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const main = $('#conteudo');

  // ---------- estado (persistido no aparelho) ----------
  const CHAVE = 'fechou:v1';
  const S = Object.assign({ lista: [], eventos: [], pedidos: [] }, ler());
  function ler() { try { return JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { return {}; } }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) { /* modo privado */ } }
  function registrar(tipo, dados) { S.eventos.push({ tipo, t: Date.now(), ...dados }); if (S.eventos.length > 500) S.eventos.shift(); salvar(); }

  let R = null;            // resultado atual { texto, r, sel:Set, opcao }
  let carregando = false;
  let ativa = null;        // parada destacada no mapa
  let metodo = null;       // método de pagamento
  let IA = false;          // Gemini configurado no deploy?

  // ---------- utilidades ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const local = p => `<span class="local"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>Corredor ${p.corredor} · Gôndola ${p.gondola}</span>`;
  const estoque = p => p.estoque <= 0 ? '<span class="estoque zero">Sem estoque nesta loja</span>'
    : p.estoque <= 5 ? `<span class="estoque pouco">Últimas ${p.estoque} unidades</span>`
      : `<span class="estoque">${p.estoque} em estoque</span>`;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2600); }
  const ICON_FECHOU = '<svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#1E7B45"/><path d="M9.5 17.5l5 5 10-11" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- IA (opcional) ----------
  fetch('api/chat').then(r => r.ok ? r.json() : null).then(j => { IA = !!(j && j.ia); }).catch(() => { });

  async function perguntar(texto) {
    if (IA) {
      try {
        const ctrl = new AbortController();
        const h = setTimeout(() => ctrl.abort(), 12000);
        const res = await fetch('api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto }), signal: ctrl.signal });
        clearTimeout(h);
        if (res.ok) {
          const j = await res.json();
          if (j && Array.isArray(j.itens)) {
            const r = E.enriquecer({
              projeto: j.projeto || 'ia', titulo: j.titulo || 'Sua lista', mensagem: j.mensagem || 'Montei sua lista:',
              entendido: j.entendido || [], itens: j.itens, opcoes: j.opcoes || [], dicas: j.dicas || [], ajustes: [], alerta: j.alerta || null
            });
            if (r.itens.length || r.opcoes.length) { r.fonte = 'gemini'; return r; }
          }
        }
      } catch (e) { /* cai para o motor local */ }
    }
    await new Promise(ok => setTimeout(ok, 450));
    return E.entender(texto);
  }

  async function enviar(texto) {
    texto = (texto || '').trim();
    if (!texto || carregando) return;
    carregando = true;
    R = { texto, r: null, sel: new Set(), opcao: null };
    render();
    const r = await perguntar(texto);
    carregando = false;
    R.r = r;
    r.itens.forEach(i => { if (!i.opcional && !i.indisponivel) R.sel.add(i.sku); });
    const rec = r.opcoes.find(o => o.recomendado) || null;
    if (rec) R.opcao = rec.sku;
    registrar('pergunta', { texto, projeto: r.projeto, fonte: r.fonte, subst: r.itens.filter(i => i.semEstoque).map(i => i.semEstoque.original.nome) });
    render();
    const resp = $('.resposta'); if (resp) resp.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- views ----------
  const EXEMPLOS = [
    'Quero instalar uma prateleira de 60 cm na parede de alvenaria',
    'O médico mandou comprar umidificador para o meu filho',
    'Minha torneira da cozinha está pingando',
    'Quero pintar meu quarto de azul',
    'Meu chuveiro queimou',
    'Pendurar quadro sem furar, moro de aluguel'
  ];

  function vInicio() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const caixa = `
      <form class="pergunta" id="form-pergunta">
        <label for="texto">Descreva o que você quer fazer</label>
        <textarea id="texto" name="texto" rows="3" placeholder="Ex.: quero instalar uma prateleira na parede da sala" maxlength="400"></textarea>
        <div class="acoes">
          ${SR ? `<button type="button" class="icone" id="mic" aria-label="Falar em vez de digitar"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>` : '<span></span>'}
          <button class="btn" type="submit" ${carregando ? 'disabled' : ''}>
            Fechou, monta pra mim
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
          </button>
        </div>
      </form>`;

    if (!R) {
      return `
        <p class="rotulo" style="margin-top:4px">Assistente da loja</p>
        <h1>O que você quer fazer hoje?</h1>
        <p class="sub">Fale do seu jeito. O Fechou entende o projeto, confere o estoque e diz onde está cada item na loja.</p>
        ${caixa}
        <p class="rotulo">Experimente</p>
        <div class="chips">${EXEMPLOS.map(e => `<button class="chip" data-acao="exemplo" data-texto="${esc(e)}">${esc(e)}</button>`).join('')}</div>
        <p class="rotulo">Como funciona</p>
        <div class="passos">
          <div class="passo"><b>1</b><strong>Diga o projeto</strong>Com suas palavras, digitando ou falando.</div>
          <div class="passo"><b>2</b><strong>Receba a lista</strong>Com corredor, gôndola e estoque.</div>
          <div class="passo"><b>3</b><strong>Pague no app</strong>E saia sem pegar fila.</div>
        </div>`;
    }
    return `
      <div class="balao-user">${esc(R.texto)}</div>
      ${carregando ? `<div class="carregando"><div class="pontos" aria-hidden="true"><i></i><i></i><i></i></div>Entendendo seu projeto e consultando o estoque…</div>` : vResposta()}
      <p class="rotulo">Perguntar outra coisa</p>
      ${caixa}
      <p style="text-align:center;margin-top:14px"><button class="remover" data-acao="recomecar">Começar do zero</button></p>`;
  }

  function vResposta() {
    const r = R.r;
    const escolhida = r.opcoes.find(o => o.sku === R.opcao);
    const itensOrd = E.rota(r.itens);
    const selItens = r.itens.filter(i => R.sel.has(i.sku));
    const n = selItens.length + (escolhida ? 1 : 0);
    const total = selItens.reduce((a, i) => a + i.produto.preco * i.qtd, 0) + (escolhida ? escolhida.produto.preco : 0);

    return `
      <section class="resposta" aria-labelledby="msg-resposta">
        <div class="cab">${ICON_FECHOU}<div>
          <p class="msg" id="msg-resposta">${esc(r.mensagem)}</p>
          <span class="fonte">${r.fonte === 'gemini' ? 'Respondido por IA (Gemini) com o estoque da loja' : 'Motor Fechou · estoque em tempo real'}</span>
        </div></div>
        ${r.entendido.length ? `<ul class="entendi" aria-label="O que o Fechou entendeu">${r.entendido.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
        ${r.alerta ? `<div class="alerta" role="note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/></svg>${esc(r.alerta)}</div>` : ''}
        ${r.opcoes.length ? `
          <p class="rotulo" style="margin-top:0">Escolha uma opção</p>
          <div class="opcoes" role="group" aria-label="Opções">
            ${r.opcoes.map(o => `
              <button class="opcao" data-acao="opcao" data-sku="${o.sku}" aria-pressed="${o.sku === R.opcao}">
                <div>
                  <span class="selo ${o.recomendado ? 'rec' : ''}">${o.recomendado ? '★ ' : ''}${esc(o.selo || '')}</span>
                  <h3>${esc(o.produto.nome)}</h3>
                  ${o.produto.desc ? `<div class="desc">${esc(o.produto.desc)}</div>` : ''}
                  <div class="meta" style="margin-top:8px">${local(o.produto)} ${estoque(o.produto)}</div>
                </div>
                <div class="preco">${brl(o.produto.preco)}</div>
              </button>`).join('')}
          </div>` : ''}
        ${itensOrd.length ? `
          <p class="rotulo" style="margin-top:${r.opcoes.length ? '18px' : '0'}">${r.opcoes.length ? 'Combina com' : 'Sua lista · na ordem do caminho'}</p>
          <ul class="itens">${itensOrd.map(vItemResultado).join('')}</ul>` : ''}
        ${r.ajustes.length ? `<p class="rotulo">Não é bem isso? Ajuste</p><div class="chips">${r.ajustes.map(a => `<button class="chip ajuste" data-acao="ajuste" data-add="${esc(a.add)}">${esc(a.label)}</button>`).join('')}</div>` : ''}
        ${r.dicas.length ? `<div class="dicas"><strong>Dica de especialista</strong>${r.dicas.map(d => `<p>${esc(d)}</p>`).join('')}</div>` : ''}
        ${r.projeto === 'nao_entendi'
          ? `<div class="botoes"><button class="btn bloco grande" data-acao="especialista">Chamar um especialista</button></div>`
          : `<p style="margin:14px 0 0;font-size:13.5px;color:var(--muted)">Ainda com dúvida? <button class="remover" data-acao="especialista" style="padding:0">Chamar um especialista</button></p>`}
      </section>
      ${n ? `
      <div class="rodape-acao">
        <div class="total">${n} ${n > 1 ? 'itens' : 'item'}<strong>${brl(total)}</strong></div>
        <button class="btn" data-acao="adicionar">Adicionar à lista</button>
      </div>` : ''}`;
  }

  function vItemResultado(i) {
    const p = i.produto, on = R.sel.has(i.sku), id = 'it-' + i.sku;
    return `
      <li class="item ${on ? 'marcado' : ''}">
        <input type="checkbox" id="${id}" data-acao="marcar" data-sku="${i.sku}" ${on ? 'checked' : ''} ${i.indisponivel ? 'disabled' : ''}>
        <div>
          <label for="${id}" class="nome">${i.qtd > 1 ? i.qtd + '× ' : ''}${esc(p.nome)}</label>
          ${i.semEstoque ? `<p class="subst">“${esc(i.semEstoque.original.nome)}” acabou nesta loja. Separamos o equivalente disponível.</p>` : ''}
          <p class="motivo">${esc(i.motivo)}</p>
          <div class="meta">${local(p)} ${estoque(p)} ${i.opcional ? '<span class="tag-opc">Opcional</span>' : ''}</div>
        </div>
        <div class="preco">${brl(p.preco * i.qtd)}${i.qtd > 1 ? `<small>${brl(p.preco)} un.</small>` : ''}</div>
      </li>`;
  }

  function itensLista() {
    return S.lista.map(l => ({ ...l, produto: E.PROD[l.sku] })).filter(l => l.produto);
  }

  function vLista() {
    const L = itensLista();
    if (!L.length) return `
      <h1>Minha lista</h1>
      <div class="vazio">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>
        <p>Sua lista está vazia.<br>Conte o que você quer fazer e o Fechou monta para você.</p>
        <a class="btn" href="#inicio">Começar</a>
      </div>`;
    const total = L.reduce((a, l) => a + l.produto.preco * l.qtd, 0);
    const un = L.reduce((a, l) => a + l.qtd, 0);
    return `
      <h1>Minha lista</h1>
      <p class="sub">${L.length} produtos · ordem do caminho na loja</p>
      <ul class="itens">
        ${E.rota(L).map(l => `
          <li class="item" style="grid-template-columns:minmax(0,1fr) auto">
            <div>
              <div class="nome">${esc(l.produto.nome)}</div>
              <div class="meta" style="margin:6px 0 10px">${local(l.produto)} ${estoque(l.produto)}</div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <div class="qtd" role="group" aria-label="Quantidade de ${esc(l.produto.nome)}">
                  <button data-acao="menos" data-sku="${l.sku}" aria-label="Diminuir">−</button>
                  <output aria-live="polite">${l.qtd}</output>
                  <button data-acao="mais" data-sku="${l.sku}" aria-label="Aumentar">+</button>
                </div>
                <button class="remover" data-acao="remover" data-sku="${l.sku}">Remover</button>
              </div>
            </div>
            <div class="preco">${brl(l.produto.preco * l.qtd)}${l.qtd > 1 ? `<small>${brl(l.produto.preco)} un.</small>` : ''}</div>
          </li>`).join('')}
      </ul>
      <div class="resumo">
        <div class="linha"><span>${un} ${un > 1 ? 'unidades' : 'unidade'}</span><span>${brl(total)}</span></div>
        <div class="linha total"><span>Total</span><span>${brl(total)}</span></div>
      </div>
      <div class="botoes">
        <a class="btn grande" href="#pagar">Pagar no app e sair sem fila</a>
        <a class="btn sec grande" href="#mapa">Ver a rota no mapa</a>
      </div>`;
  }

  // ---------- mapa da loja ----------
  const CX = c => c <= 10 ? 10 + 34 * (c - 1) + 17 : 350 - 34 * (c - 11) - 17;
  const GY = (c, g) => { const k = 'ABCD'.indexOf(g); return c <= 10 ? 312 + k * 36 : 206 - k * 36; };
  const CORREDOR_Y = 255;

  function svgMapa(paradas) {
    let s = `<svg viewBox="0 0 360 520" role="img" aria-label="Mapa da loja com ${paradas.length} paradas numeradas na ordem do caminho">`;
    s += `<rect x="6" y="40" width="348" height="440" rx="16" fill="#F6F8F6" stroke="#C9D3CB" stroke-width="2"/>`;
    s += `<text x="180" y="28" text-anchor="middle" font-size="12" font-weight="700" fill="#56665B">Fundo da loja</text>`;
    // gôndolas (estantes) — faixas escuras entre corredores
    for (let k = 0; k <= 10; k++) {
      const x = 10 + 34 * k;
      s += `<rect x="${Math.max(10, x - 4)}" y="74" width="${k === 0 || k === 10 ? 4 : 8}" height="150" rx="2" fill="#C9D3CB"/>`;
      s += `<rect x="${Math.max(10, x - 4)}" y="286" width="${k === 0 || k === 10 ? 4 : 8}" height="150" rx="2" fill="#C9D3CB"/>`;
    }
    for (let c = 1; c <= 20; c++) {
      const y = c <= 10 ? 300 : 66;
      s += `<text x="${CX(c)}" y="${c <= 10 ? 452 : y}" text-anchor="middle" font-size="11" font-weight="700" fill="#56665B">${c}</text>`;
    }
    s += `<rect x="10" y="234" width="340" height="44" fill="#E4F2E9"/>`;
    s += `<text x="180" y="260" text-anchor="middle" font-size="11" font-weight="700" fill="#155C33" letter-spacing=".08em">CORREDOR CENTRAL</text>`;
    // entrada e caixas
    s += `<rect x="40" y="472" width="80" height="16" rx="4" fill="#1E7B45"/><text x="80" y="508" text-anchor="middle" font-size="12" font-weight="700" fill="#14231A">Entrada</text>`;
    s += `<rect x="228" y="472" width="100" height="16" rx="4" fill="#14231A"/><text x="278" y="508" text-anchor="middle" font-size="12" font-weight="700" fill="#14231A">Saída expressa</text>`;

    if (paradas.length) {
      const pts = [[80, 470], [80, CORREDOR_Y]];
      paradas.forEach(p => { const x = CX(p.produto.corredor), y = GY(p.produto.corredor, p.produto.gondola); pts.push([x, CORREDOR_Y], [x, y], [x, CORREDOR_Y]); });
      pts.push([278, CORREDOR_Y], [278, 470]);
      s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="#F5B700" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="2 7"/>`;
      // agrupa paradas no mesmo ponto
      const grupos = {};
      paradas.forEach((p, i) => { const k = p.produto.corredor + p.produto.gondola; (grupos[k] = grupos[k] || []).push({ p, n: i + 1 }); });
      Object.values(grupos).forEach(g => {
        const { p } = g[0];
        const x = CX(p.produto.corredor), y = GY(p.produto.corredor, p.produto.gondola);
        const pego = g.every(x => x.p.pego), at = g.some(x => x.p.sku === ativa);
        if (at) s += `<circle cx="${x}" cy="${y}" r="19" fill="none" stroke="#F5B700" stroke-width="3"/>`;
        s += `<circle cx="${x}" cy="${y}" r="13" fill="${pego ? '#1E7B45' : '#F5B700'}" stroke="#fff" stroke-width="2.5"/>`;
        s += `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="${g.length > 1 ? 9 : 12}" font-weight="800" fill="${pego ? '#fff' : '#14231A'}">${g.map(x => x.n).join('·')}</text>`;
      });
    }
    s += `<circle cx="80" cy="470" r="7" fill="#1E7B45" stroke="#fff" stroke-width="3"/>`;
    return s + '</svg>';
  }

  function vMapa() {
    const L = E.rota(itensLista());
    const pegos = L.filter(l => l.pego).length;
    if (!L.length) return `
      <h1>Mapa da loja</h1>
      <p class="sub">Monte sua lista e o Fechou traça o caminho mais curto pelos corredores.</p>
      <div class="mapa-card">${svgMapa([])}</div>
      <div class="botoes"><a class="btn grande" href="#inicio">Montar minha lista</a></div>`;
    return `
      <h1>Sua rota</h1>
      <p class="sub">${L.length} paradas, da entrada até a saída expressa. Toque em uma parada para ver no mapa.</p>
      <div class="mapa-card">${svgMapa(L)}</div>
      <div style="margin-top:14px;font-size:14px;font-weight:700">${pegos} de ${L.length} no carrinho</div>
      <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="${L.length}" aria-valuenow="${pegos}" aria-label="Itens já pegos"><i style="width:${(pegos / L.length) * 100}%"></i></div>
      <ol class="paradas">
        ${L.map((l, i) => `
          <li class="parada ${l.pego ? 'pego' : ''} ${l.sku === ativa ? 'ativa' : ''}">
            <button class="num" data-acao="ver" data-sku="${l.sku}" aria-label="Mostrar parada ${i + 1} no mapa" style="border:0;cursor:pointer;font:inherit;font-weight:800">${i + 1}</button>
            <div><div class="nome">${l.qtd > 1 ? l.qtd + '× ' : ''}${esc(l.produto.nome)}</div><div class="onde">Corredor ${l.produto.corredor} · Gôndola ${l.produto.gondola}</div></div>
            <button class="pegar" data-acao="pegar" data-sku="${l.sku}" aria-pressed="${!!l.pego}">${l.pego ? 'Peguei ✓' : 'Peguei'}</button>
          </li>`).join('')}
      </ol>
      <div class="botoes">
        <a class="btn grande" href="#pagar">${pegos === L.length ? 'Tudo certo! Pagar no app' : 'Pagar no app'}</a>
      </div>`;
  }

  // ---------- pagamento ----------
  function qrSvg(seed) {
    // QR ilustrativo (não é um Pix real) — gerado a partir do código do pedido
    let h = 0; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (h = (h * 1103515245 + 12345) >>> 0) / 4294967296;
    const N = 25; let r = '';
    const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (finder(x, y)) continue;
      if (rnd() > .52) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    const f = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
    return `<svg viewBox="0 0 ${N} ${N}" class="qr" role="img" aria-label="QR code de demonstração" shape-rendering="crispEdges" fill="#14231A">${r}${f(0, 0)}${f(N - 7, 0)}${f(0, N - 7)}</svg>`;
  }

  function vPagar() {
    const L = itensLista();
    if (!L.length) return vLista();
    const total = L.reduce((a, l) => a + l.produto.preco * l.qtd, 0);
    const ref = 'FX' + String(Math.round(total * 100)).slice(-4) + L.length;
    return `
      <h1>Pagamento</h1>
      <p class="sub">Pague aqui e mostre o código na saída expressa. Sem fila no caixa.</p>
      <div class="resumo" style="margin-top:0">
        ${L.map(l => `<div class="linha"><span>${l.qtd}× ${esc(l.produto.nome)}</span><span>${brl(l.produto.preco * l.qtd)}</span></div>`).join('')}
        <div class="linha total"><span>Total</span><span>${brl(total)}</span></div>
      </div>
      <p class="rotulo">Como você quer pagar?</p>
      <div class="metodos" role="group" aria-label="Forma de pagamento">
        <button class="metodo" data-acao="metodo" data-m="pix" aria-pressed="${metodo === 'pix'}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l4 4-4 4-4-4 4-4zM12 14l4 4-4 4-4-4 4-4zM2 12l4-4 4 4-4 4-4-4zM14 12l4-4 4 4-4 4-4-4z"/></svg>
          <span>Pix<small>Aprovação na hora</small></span>
        </button>
        <button class="metodo" data-acao="metodo" data-m="cartao" aria-pressed="${metodo === 'cartao'}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>
          <span>Cartão cadastrado na conta da loja<small>Cobrança em 1 toque</small></span>
        </button>
      </div>
      ${metodo === 'pix' ? `
        <div class="pix" style="margin-top:14px">
          <h2>Escaneie com o app do seu banco</h2>
          ${qrSvg(ref)}
          <span class="demo">QR de demonstração · nenhum valor é cobrado</span>
          <div class="botoes"><button class="btn grande" data-acao="pagar">Simular pagamento aprovado</button></div>
        </div>` : ''}
      ${metodo === 'cartao' ? `
        <div class="pix" style="margin-top:14px;text-align:left">
          <h2>Confirmar pagamento</h2>
          <p class="sub" style="margin:0">Em produção, usa o cartão já salvo na conta do cliente na loja. Nesta demonstração nenhum dado de cartão é pedido ou cobrado.</p>
          <div class="botoes"><button class="btn grande" data-acao="pagar">Confirmar ${brl(total)}</button></div>
        </div>` : ''}`;
  }

  function vPedido() {
    const p = S.pedidos[S.pedidos.length - 1];
    if (!p) return vInicio();
    return `
      <div class="sucesso">
        <div class="ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
        <h1>Fechou!</h1>
        <p class="sub">Pagamento aprovado. Mostre este código na saída expressa.</p>
      </div>
      <div class="pix">
        <span class="rotulo" style="margin:0">Código de saída</span>
        <div class="codigo">${esc(p.codigo)}</div>
        ${qrSvg(p.codigo)}
        <div class="resumo" style="text-align:left">
          ${p.itens.map(i => `<div class="linha"><span>${i.qtd}× ${esc(i.nome)}</span><span>${brl(i.preco * i.qtd)}</span></div>`).join('')}
          <div class="linha total"><span>Total pago</span><span>${brl(p.total)}</span></div>
        </div>
      </div>
      <div class="botoes"><button class="btn sec grande" data-acao="novo">Fazer outro projeto</button></div>`;
  }

  // ---------- painel da loja ----------
  function vPainel() {
    const ev = S.eventos;
    const perg = ev.filter(e => e.tipo === 'pergunta');
    const listas = ev.filter(e => e.tipo === 'lista').length;
    const esp = ev.filter(e => e.tipo === 'especialista').length;
    const ped = S.pedidos;
    const receita = ped.reduce((a, p) => a + p.total, 0);
    const conv = perg.length ? Math.round(ped.length / perg.length * 100) : 0;
    const porProj = {};
    perg.forEach(p => { const n = (E.PROJETOS.find(x => x.id === p.projeto) || {}).titulo || (p.projeto === 'busca' ? 'Busca de produto' : p.projeto === 'nao_entendi' ? 'Não entendido' : 'IA (outros)'); porProj[n] = (porProj[n] || 0) + 1; });
    const proj = Object.entries(porProj).sort((a, b) => b[1] - a[1]);
    const max = proj.length ? proj[0][1] : 1;
    const lacunas = perg.filter(p => p.projeto === 'nao_entendi' || p.projeto === 'busca').slice(-6).reverse();
    const faltas = {}; perg.forEach(p => (p.subst || []).forEach(n => { faltas[n] = (faltas[n] || 0) + 1; }));

    return `
      <p class="rotulo" style="margin-top:4px">Área da loja</p>
      <h1>Relatório de uso</h1>
      <p class="sub">O que os clientes pedem ao Fechou nesta loja.</p>
      ${!perg.length ? `<div class="vazio"><p>Ainda não há perguntas registradas.<br>Faça uma pergunta na aba Perguntar e volte aqui.</p><a class="btn" href="#inicio">Fazer uma pergunta</a></div>` : `
      <div class="kpis">
        <div class="kpi"><span>Perguntas</span><strong>${perg.length}</strong></div>
        <div class="kpi"><span>Listas montadas</span><strong>${listas}</strong></div>
        <div class="kpi"><span>Pedidos pagos no app</span><strong>${ped.length}</strong></div>
        <div class="kpi"><span>Pergunta → compra</span><strong>${conv}%</strong></div>
        <div class="kpi"><span>Ticket médio</span><strong>${ped.length ? brl(receita / ped.length) : '—'}</strong></div>
        <div class="kpi"><span>Especialistas chamados</span><strong>${esp}</strong></div>
      </div>
      <p class="rotulo">Projetos mais pedidos</p>
      <div class="barras">${proj.map(([n, v]) => `<div class="barra"><span>${esc(n)}</span><span>${v}</span><div class="trilho"><i style="width:${v / max * 100}%"></i></div></div>`).join('')}</div>
      ${Object.keys(faltas).length ? `<p class="rotulo">Procurados sem estoque (substituídos)</p><ul class="lacunas">${Object.entries(faltas).map(([n, v]) => `<li>${esc(n)}<small>${v}×</small></li>`).join('')}</ul>` : ''}
      ${lacunas.length ? `<p class="rotulo">O que o Fechou ainda não sabe resolver</p><ul class="lacunas">${lacunas.map(l => `<li>“${esc(l.texto)}”<small>${new Date(l.t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small></li>`).join('')}</ul>` : ''}
      <p class="nota">Dados desta demonstração, guardados só neste aparelho. Em produção, a loja vê o consolidado de todas as sessões, sem dados pessoais (LGPD).</p>
      <div class="botoes"><button class="btn sec" data-acao="limpar">Limpar dados da demonstração</button></div>`}`;
  }

  // ---------- especialista ----------
  function chamarEspecialista() {
    const senha = 'A' + String(Math.floor(Math.random() * 90) + 10);
    const primeiro = R && R.r && R.r.itens[0];
    const onde = primeiro ? `perto do corredor ${primeiro.produto.corredor}` : 'no balcão de atendimento, perto da entrada';
    registrar('especialista', { texto: R ? R.texto : '' });
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-t">
        <p class="rotulo" style="margin-top:0">Especialista a caminho</p>
        <h2 id="modal-t">Sua senha é ${senha}</h2>
        <p class="sub">Um vendedor especialista recebeu seu pedido${R ? ' com o que você já descreveu' : ''}. Aguarde ${onde}: tempo estimado de 3 minutos.</p>
        <button class="btn bloco grande" data-fechar>Ok, vou aguardar</button>
      </div>`;
    document.body.appendChild(fundo);
    const fechar = () => fundo.remove();
    fundo.addEventListener('click', e => { if (e.target === fundo || e.target.hasAttribute('data-fechar')) fechar(); });
    fundo.addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });
    $('[data-fechar]', fundo).focus();
  }

  // ---------- render e roteamento ----------
  const VIEWS = { inicio: vInicio, lista: vLista, mapa: vMapa, pagar: vPagar, pedido: vPedido, painel: vPainel };
  function rotaAtual() { const h = location.hash.replace('#', ''); return VIEWS[h] ? h : 'inicio'; }

  function render() {
    const r = rotaAtual();
    main.innerHTML = VIEWS[r]();
    const aba = { pagar: 'lista', pedido: 'lista' }[r] || r;
    document.querySelectorAll('.abas a').forEach(a => { if (a.dataset.aba === aba) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const n = S.lista.reduce((a, l) => a + l.qtd, 0);
    const b = $('#badge'); b.hidden = !n; b.textContent = n;
    ligarForm();
  }

  function ligarForm() {
    const f = $('#form-pergunta'); if (!f) return;
    const ta = $('#texto', f);
    f.addEventListener('submit', e => { e.preventDefault(); enviar(ta.value); });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(ta.value); } });
    const mic = $('#mic');
    if (mic) mic.addEventListener('click', () => ouvir(ta, mic));
  }

  function ouvir(ta, mic) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true;
    mic.classList.add('ouvindo'); mic.setAttribute('aria-label', 'Ouvindo… toque para parar');
    rec.onresult = e => { ta.value = Array.from(e.results).map(r => r[0].transcript).join(' '); };
    rec.onend = () => { mic.classList.remove('ouvindo'); if (ta.value.trim()) enviar(ta.value); };
    rec.onerror = () => { mic.classList.remove('ouvindo'); toast('Não consegui ouvir. Tente digitar.'); };
    mic.onclick = () => rec.stop();
    rec.start();
  }

  function addLista(sku, qtd) {
    const l = S.lista.find(x => x.sku === sku);
    if (l) l.qtd += qtd; else S.lista.push({ sku, qtd, pego: false });
  }

  // ---------- ações ----------
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-acao]'); if (!el) return;
    const a = el.dataset.acao, sku = el.dataset.sku;
    const L = S.lista.find(x => x.sku === sku);
    switch (a) {
      case 'exemplo': $('#texto').value = el.dataset.texto; enviar(el.dataset.texto); break;
      case 'ajuste': { const t = R.texto + ', ' + el.dataset.add; enviar(t); break; }
      case 'opcao': R.opcao = R.opcao === sku ? null : sku; render(); break;
      case 'marcar': return; // tratado no 'change'
      case 'adicionar': {
        const r = R.r; let n = 0;
        r.itens.filter(i => R.sel.has(i.sku)).forEach(i => { addLista(i.sku, i.qtd); n++; });
        if (R.opcao) { addLista(R.opcao, 1); n++; }
        registrar('lista', { projeto: r.projeto, n });
        salvar(); toast(n + (n > 1 ? ' itens adicionados' : ' item adicionado') + ' à sua lista');
        location.hash = 'lista'; break;
      }
      case 'recomecar': R = null; render(); break;
      case 'especialista': chamarEspecialista(); break;
      case 'mais': L.qtd++; salvar(); render(); break;
      case 'menos': if (L.qtd > 1) L.qtd--; else S.lista = S.lista.filter(x => x !== L); salvar(); render(); break;
      case 'remover': S.lista = S.lista.filter(x => x !== L); salvar(); render(); toast('Item removido'); break;
      case 'ver': ativa = ativa === sku ? null : sku; render(); break;
      case 'pegar': L.pego = !L.pego; ativa = sku; salvar(); render(); break;
      case 'metodo': metodo = el.dataset.m; render(); break;
      case 'pagar': {
        const itens = itensLista();
        const total = itens.reduce((s, l) => s + l.produto.preco * l.qtd, 0);
        const codigo = Math.random().toString(36).slice(2, 8).toUpperCase().replace(/[01OI]/g, '7');
        S.pedidos.push({ codigo, total, metodo, t: Date.now(), itens: itens.map(l => ({ sku: l.sku, nome: l.produto.nome, preco: l.produto.preco, qtd: l.qtd })) });
        S.lista = []; metodo = null; R = null; salvar();
        location.hash = 'pedido'; break;
      }
      case 'novo': location.hash = 'inicio'; break;
      case 'limpar': S.eventos = []; S.pedidos = []; salvar(); render(); toast('Dados da demonstração apagados'); break;
    }
  });
  document.addEventListener('change', e => {
    const el = e.target.closest('[data-acao="marcar"]'); if (!el || !R) return;
    if (el.checked) R.sel.add(el.dataset.sku); else R.sel.delete(el.dataset.sku);
    const y = window.scrollY; render(); window.scrollTo(0, y);
    const novo = document.getElementById(el.id); if (novo) novo.focus();
  });

  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); main.focus({ preventScroll: true }); });
  $('#loja-nome').textContent = LOJA.nome;
  render();
})();
