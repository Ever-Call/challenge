/*
 * Fechou — motor de recomendação local.
 * Entende o projeto descrito com as palavras do cliente, aplica o conhecimento
 * técnico de um vendedor experiente e monta a lista com o estoque da loja.
 * Funciona 100% no navegador. Quando a IA (Gemini) está configurada no deploy,
 * ela é usada primeiro e este motor vira o plano B.
 */
(function (root) {
  const DATA = (typeof module !== 'undefined' && module.exports)
    ? require('./data.js')
    : root.FECHOU_DATA;

  const PROD = Object.fromEntries(DATA.PRODUTOS.map(p => [p.sku, p]));

  // ---------- utilidades de texto ----------
  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/²/g, '2')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const NUM_PALAVRA = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
  function quantidadeDe(t, palavras) {
    const re = new RegExp('(\\d+|' + Object.keys(NUM_PALAVRA).join('|') + ')\\s+(?:\\w+\\s+)?(' + palavras + ')', 'i');
    const m = t.match(re);
    if (!m) return null;
    const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : NUM_PALAVRA[m[1]];
    return n > 0 && n < 50 ? n : null;
  }
  const tem = (t, ...palavras) => palavras.some(p => new RegExp('\\b' + p, 'i').test(t));

  // ---------- conhecimento: projetos ----------
  const PROJETOS = [
    {
      id: 'prateleira',
      titulo: 'Instalar prateleira',
      palavras: ['prateleira', 'nicho', 'estante de parede'],
      resolver(t) {
        const r = base(this);
        // tamanho
        let tam = 60;
        let mt = t.match(/(\d{2,3})\s*(cm|centimetro)/) || t.match(/de (\d{2,3})\b/);
        const mm = t.match(/\b(1|um)\s*(m|metro)\b/);
        if (!mt && mm) mt = [null, '100'];
        if (mt) {
          const v = parseInt(mt[1], 10);
          tam = [60, 80, 100].reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
        } else {
          r.entendido.push('60 cm (tamanho mais vendido)');
          r.ajustes.push({ label: 'É de 80 cm', add: '80 cm' }, { label: 'É de 1 metro', add: '100 cm' });
        }
        if (mt) r.entendido.push(tam + ' cm');
        const qtd = quantidadeDe(t, 'prateleira') || 1;
        if (qtd > 1) r.entendido.push(qtd + ' prateleiras');

        // tipo de parede: o "pulo do gato" técnico
        let parede = 'alvenaria', paredeInformada = true;
        if (tem(t, 'drywall', 'gesso', 'dry wall')) parede = 'drywall';
        else if (tem(t, 'madeira', 'mdf', 'armario')) parede = 'madeira';
        else if (!tem(t, 'alvenaria', 'tijolo', 'concreto', 'bloco', 'cimento')) paredeInformada = false;
        r.entendido.push('parede de ' + parede + (paredeInformada ? '' : ' (a mais comum)'));
        if (!paredeInformada) r.ajustes.push({ label: 'Minha parede é drywall', add: 'parede de drywall' });

        const sku = { 60: 'PRA060B', 80: 'PRA080B', 100: 'PRA100B' }[tam];
        r.itens.push({ sku, qtd, motivo: 'A prateleira de ' + tam + ' cm.' });
        const pares = tam >= 100 ? 2 : 1;
        r.itens.push({ sku: 'SUPL15', qtd: pares * qtd, motivo: tam >= 100 ? 'Prateleira de 1 m precisa de 2 pares de suporte para não envergar.' : 'Um par de suportes segura até 15 kg por prateleira.' });

        if (parede === 'alvenaria') {
          r.itens.push({ sku: 'BUC8KIT', qtd: 1, motivo: 'Parede de alvenaria exige bucha: parafuso direto no tijolo não segura peso.' });
          r.itens.push({ sku: 'BROW8', qtd: 1, motivo: 'Broca comum não fura tijolo. A de vídea 8 mm tem o mesmo diâmetro da bucha nº 8.' });
        } else if (parede === 'drywall') {
          r.itens.push({ sku: 'BUCDRY', qtd: qtd, motivo: 'Drywall é oco: bucha comum solta. A basculante abre atrás da placa e trava.' });
          r.dicas.push('No drywall, procure o montante metálico (a cada 40–60 cm) para fixar o suporte com mais firmeza.');
        } else {
          r.itens.push({ sku: 'PARMAD', qtd: 1, motivo: 'Em madeira não precisa de bucha: parafuso para madeira direto.' });
        }
        r.itens.push({ sku: 'NIVBOL', qtd: 1, motivo: 'Para a prateleira não ficar torta.' });
        r.itens.push({ sku: 'FURAD', qtd: 1, motivo: 'Só se você não tiver uma em casa.', opcional: true });
        r.itens.push({ sku: 'TRENA5', qtd: 1, motivo: 'Para marcar a altura dos furos.', opcional: true });
        r.mensagem = 'Prateleira de ' + tam + ' cm em parede de ' + parede + '. Separei tudo que você precisa, na ordem do seu caminho pela loja.';
        return r;
      }
    },
    {
      id: 'umidificador',
      titulo: 'Escolher umidificador',
      palavras: ['umidificador', 'ar seco', 'umidade do ar', 'umidificar'],
      resolver(t) {
        const r = base(this);
        const crianca = tem(t, 'filho', 'filha', 'crianca', 'bebe', 'nene', 'quarto infantil');
        const saude = tem(t, 'alergia', 'alergico', 'rinite', 'medico', 'pediatra', 'asma', 'respira');
        if (crianca) r.entendido.push('quarto de criança');
        if (saude) r.entendido.push('indicação médica / alergia');
        r.mensagem = (saude || crianca)
          ? 'Tranquilo. Para alergia, o melhor é o ultrassônico com filtro antiácaro. Temos três opções em estoque:'
          : 'O ultrassônico é o mais indicado para casa: silencioso e econômico. Temos três opções:';
        r.opcoes = [
          { sku: 'UMIESS', selo: 'Melhor preço' },
          { sku: 'UMICON', selo: 'Mede a umidade sozinho' },
          { sku: 'UMIPRE', selo: crianca ? 'Ideal para quarto de criança' : 'Mais silencioso', recomendado: crianca }
        ];
        if (!crianca) r.opcoes[1].recomendado = true;
        r.itens.push({ sku: 'ESSEUC', qtd: 1, motivo: 'Ajuda na respiração. Coloque só no compartimento de essência.', opcional: true });
        r.dicas.push('Mantenha a umidade do ar entre 40% e 60% e lave o reservatório a cada 3 dias.');
        if (crianca) r.dicas.push('Para bebês, confirme com o pediatra antes de usar qualquer essência.');
        return r;
      }
    },
    {
      id: 'torneira',
      titulo: 'Torneira',
      palavras: ['torneira', 'pingando', 'goteira na pia', 'vazando na pia'],
      resolver(t) {
        const r = base(this);
        const local = tem(t, 'cozinha') ? 'cozinha' : tem(t, 'banheiro', 'lavatorio', 'pia do banheiro') ? 'banheiro' : null;
        if (local) r.entendido.push(local);
        else r.ajustes.push({ label: 'É na cozinha', add: 'cozinha' }, { label: 'É no banheiro', add: 'banheiro' });
        const torneira = local === 'banheiro' ? 'TORBAN' : 'TORCOZ';
        const vazando = tem(t, 'pingando', 'vazando', 'vaza', 'goteja', 'pinga', 'gotejando');
        if (vazando && !tem(t, 'trocar', 'nova', 'substituir', 'quebr')) {
          r.titulo = 'Consertar torneira pingando';
          r.entendido.push('torneira pingando');
          r.mensagem = 'Antes de trocar a torneira inteira: na maioria dos casos o problema é a vedação gasta, e o reparo custa bem menos. Veja:';
          r.itens.push({ sku: 'REPTOR', qtd: 1, motivo: 'Resolve a maioria das torneiras pingando. Serve em torneiras de 1/2".' });
          r.itens.push({ sku: 'VEDROS', qtd: 1, motivo: 'Para a rosca não vazar depois de montar.' });
          r.itens.push({ sku: 'CHAAJU', qtd: 1, motivo: 'Para abrir a torneira sem espanar.', opcional: true });
          r.itens.push({ sku: torneira, qtd: 1, motivo: 'Se o corpo da torneira estiver trincado, aí sim vale trocar.', opcional: true });
          r.ajustes.push({ label: 'Quero trocar a torneira', add: 'quero trocar a torneira' });
        } else {
          r.titulo = 'Trocar torneira';
          r.mensagem = 'Para trocar a torneira' + (local === 'cozinha' ? ' da cozinha' : local === 'banheiro' ? ' do banheiro' : '') + ', você vai precisar de:';
          r.itens.push({ sku: torneira, qtd: 1, motivo: local ? 'Modelo para ' + local + '.' : 'Considerei cozinha. Ajuste se for banheiro.' });
          r.itens.push({ sku: 'VEDROS', qtd: 1, motivo: 'Sem fita veda rosca, a conexão vaza.' });
          r.itens.push({ sku: 'FLEX40', qtd: 1, motivo: 'O flexível antigo costuma ressecar: troque junto.' });
          r.itens.push({ sku: 'CHAAJU', qtd: 1, motivo: 'Para apertar sem riscar o cromado.', opcional: true });
        }
        r.alerta = 'Feche o registro de água antes de começar.';
        return r;
      }
    },
    {
      id: 'pintura',
      titulo: 'Pintar parede',
      palavras: ['pintar', 'pintura', 'tinta', 'repintar'],
      resolver(t) {
        const r = base(this);
        let area = null, origem = '';
        const ma = t.match(/(\d+(?:[.,]\d+)?)\s*(m2|metros quadrados|metro quadrado)/);
        if (ma) { area = parseFloat(ma[1].replace(',', '.')); origem = area + ' m² informados'; }
        else if (tem(t, 'sala')) { area = 47; origem = 'sala média: ~47 m² de parede'; }
        else if (tem(t, 'quarto')) { area = 31; origem = 'quarto 3x3 m: ~31 m² de parede'; }
        else if (tem(t, 'banheiro')) { area = 20; origem = 'banheiro: ~20 m² de parede'; }
        else if (tem(t, 'cozinha')) { area = 28; origem = 'cozinha: ~28 m² de parede'; }
        else { area = 10; origem = 'uma parede de ~10 m²'; r.ajustes.push({ label: 'É um quarto inteiro', add: 'quarto' }, { label: 'É uma sala', add: 'sala' }); }
        r.entendido.push(origem);
        const litros = area * 2 / 10; // 2 demãos, rendimento ~10 m²/L por demão
        const galoes = Math.max(1, Math.ceil(litros / 3.6));
        r.entendido.push('2 demãos ≈ ' + litros.toFixed(1).replace('.', ',') + ' L');
        const cores = ['azul', 'verde', 'cinza', 'amarel', 'rosa', 'bege', 'vermelh', 'preto', 'lilas', 'roxo', 'laranja', 'marrom', 'colorid', 'cor '];
        const cor = cores.find(c => t.includes(c));
        if (cor) {
          r.itens.push({ sku: 'TINCO36', qtd: galoes, motivo: 'Cor preparada na hora na máquina de cores (corredor 2). ' + galoes + ' galão(ões) para ' + area + ' m² em 2 demãos.' });
          r.entendido.push('tinta colorida');
        } else {
          r.itens.push({ sku: 'TINBR36', qtd: galoes, motivo: galoes + ' galão(ões) de 3,6 L cobrem ' + area + ' m² com 2 demãos.' });
          r.ajustes.push({ label: 'Quero uma cor', add: 'cor azul' });
        }
        r.itens.push({ sku: 'ROLO23', qtd: 1, motivo: 'Rolo de lã é o certo para tinta acrílica em parede.' });
        r.itens.push({ sku: 'BANDEJ', qtd: 1, motivo: 'Para carregar o rolo sem escorrer.' });
        r.itens.push({ sku: 'TRINCH', qtd: 1, motivo: 'O rolo não alcança cantos e rodapés.' });
        r.itens.push({ sku: 'FITCRE', qtd: 1, motivo: 'Protege tomadas, batentes e o teto.' });
        r.itens.push({ sku: 'LONA', qtd: 1, motivo: 'Protege o piso e os móveis.' });
        const reparo = tem(t, 'buraco', 'furo', 'rachad', 'trinca', 'descascando', 'mofo', 'estragad');
        r.itens.push({ sku: 'LIXA120', qtd: 1, motivo: reparo ? 'Lixe a massa depois de seca.' : 'Uma lixada leve faz a tinta aderir melhor.', opcional: !reparo });
        if (reparo) {
          r.itens.push({ sku: 'MASCOR', qtd: 1, motivo: 'Tampa furos e trincas antes de pintar.' });
          r.entendido.push('parede precisa de reparo');
        }
        r.mensagem = 'Calculei a tinta para ' + origem.replace(/ informados$/, '') + '. Esta é a lista completa:';
        r.dicas.push('Espere 4 horas entre uma demão e outra.');
        return r;
      }
    },
    {
      id: 'chuveiro',
      titulo: 'Trocar chuveiro',
      palavras: ['chuveiro', 'ducha eletrica', 'resistencia queimou'],
      resolver(t) {
        const r = base(this);
        const v = tem(t, '220') ? '220' : (tem(t, '127', '110') ? '127' : null);
        if (v) {
          r.entendido.push(v + ' V');
          r.itens.push({ sku: v === '220' ? 'CHU220' : 'CHU127', qtd: 1, motivo: 'Chuveiro na voltagem da sua casa (' + v + ' V).' });
          r.mensagem = 'Chuveiro ' + v + ' V e os itens para instalar com segurança:';
        } else {
          r.mensagem = 'Confira a voltagem no chuveiro antigo ou no quadro de luz: chuveiro na voltagem errada queima na hora. Escolha o seu:';
          r.opcoes = [{ sku: 'CHU220', selo: '220 V' }, { sku: 'CHU127', selo: '127 V (110)' }];
          r.ajustes.push({ label: 'Minha casa é 220 V', add: '220v' }, { label: 'Minha casa é 127 V', add: '127v' });
        }
        r.itens.push({ sku: 'CONBOR', qtd: 1, motivo: 'Emenda com fita isolante esquenta e derrete. O borne de porcelana evita isso.' });
        r.itens.push({ sku: 'VEDROS', qtd: 1, motivo: 'Para a rosca do chuveiro não vazar.' });
        r.itens.push({ sku: 'FITISO', qtd: 1, motivo: 'Para isolar o acabamento dos fios.' });
        r.itens.push({ sku: 'TESTEN', qtd: 1, motivo: 'Confirme que não tem energia antes de mexer nos fios.', opcional: true });
        r.alerta = 'Desligue o disjuntor do chuveiro antes de começar.';
        return r;
      }
    },
    {
      id: 'lampada',
      titulo: 'Trocar lâmpada',
      palavras: ['lampada', 'luz queimou', 'queimou a luz'],
      resolver(t) {
        const r = base(this);
        const qtd = quantidadeDe(t, 'lampada') || 1;
        const quente = tem(t, 'amarela', 'quente', 'aconchegante', 'quarto', 'sala');
        r.entendido.push(quente ? 'luz amarela (aconchegante)' : 'luz branca');
        if (!quente) r.ajustes.push({ label: 'Prefiro luz amarela', add: 'luz amarela' });
        r.itens.push({ sku: quente ? 'LEDQUE' : 'LEDE27', qtd, motivo: 'LED 9 W ilumina como uma incandescente de 60 W e gasta 85% menos. Rosca E27 é a comum.' });
        r.mensagem = 'Aqui está a lâmpada certa:';
        r.dicas.push('Luz amarela para quartos e salas. Branca para cozinha, banheiro e área de trabalho.');
        return r;
      }
    },
    {
      id: 'quadro',
      titulo: 'Pendurar quadro',
      palavras: ['quadro', 'pendurar', 'espelho na parede', 'pendurar foto'],
      resolver(t) {
        const r = base(this);
        const semFurar = tem(t, 'sem furar', 'nao posso furar', 'nao quero furar', 'aluguel', 'alugad', 'azulejo', 'nao pode furar');
        const pesado = tem(t, 'pesado', 'grande', 'espelho');
        if (semFurar) {
          r.entendido.push('sem furar a parede');
          r.itens.push({ sku: 'GANADE', qtd: 1, motivo: 'Gancho adesivo segura até 2 kg por par e sai sem marcar a parede.' });
          if (pesado) r.dicas.push('Para quadros acima de 4 kg o adesivo não é seguro. Nesse caso é melhor furar.');
        } else if (pesado) {
          r.entendido.push('quadro pesado');
          r.itens.push({ sku: 'BUC8KIT', qtd: 1, motivo: 'Quadro pesado precisa de bucha. Prego sozinho solta.' });
          r.itens.push({ sku: 'BROW8', qtd: 1, motivo: 'Broca de vídea para alvenaria.' });
          r.itens.push({ sku: 'FURAD', qtd: 1, motivo: 'Só se você não tiver uma em casa.', opcional: true });
        } else {
          r.itens.push({ sku: 'GANQUA', qtd: 1, motivo: 'Para quadros leves, o gancho com prego resolve.' });
          r.itens.push({ sku: 'MARTEL', qtd: 1, motivo: 'Se não tiver em casa.', opcional: true });
          r.ajustes.push({ label: 'Não posso furar', add: 'sem furar' }, { label: 'É pesado', add: 'pesado' });
        }
        r.itens.push({ sku: 'NIVBOL', qtd: 1, motivo: 'Para o quadro ficar reto.', opcional: true });
        r.mensagem = 'Para pendurar o quadro:';
        return r;
      }
    },
    {
      id: 'silicone',
      titulo: 'Vedar box / pia',
      palavras: ['silicone', 'vedar box', 'box vazando', 'rejunte do box', 'vedar a pia', 'mofo no box'],
      resolver(t) {
        const r = base(this);
        r.itens.push({ sku: 'SILACE', qtd: 1, motivo: 'Acético antimofo é o indicado para áreas molhadas.' });
        r.itens.push({ sku: 'APLSIL', qtd: 1, motivo: 'Sem a pistola não dá para aplicar o tubo.' });
        r.itens.push({ sku: 'ESTILE', qtd: 1, motivo: 'Para tirar o silicone velho e cortar o bico.' });
        r.itens.push({ sku: 'LUVBOR', qtd: 1, motivo: 'Silicone acético irrita a pele.', opcional: true });
        r.mensagem = 'Para vedar com silicone:';
        r.dicas.push('Remova todo o silicone velho e deixe 24 h sem água depois de aplicar.');
        return r;
      }
    },
    {
      id: 'desentupir',
      titulo: 'Desentupir pia',
      palavras: ['entupi', 'desentupir', 'pia entupida', 'ralo entupido'],
      resolver(t) {
        const r = base(this);
        r.itens.push({ sku: 'DESPIA', qtd: 1, motivo: 'Resolve a maioria dos entupimentos de pia sem produto químico.' });
        r.itens.push({ sku: 'LUVBOR', qtd: 1, motivo: 'Para mexer no sifão com segurança.' });
        r.itens.push({ sku: 'SIFUNI', qtd: 1, motivo: 'Se o sifão estiver rachado ou muito sujo, vale trocar.', opcional: true });
        r.mensagem = 'Para desentupir a pia:';
        r.dicas.push('Abra o sifão (a peça em curva embaixo da pia) com um balde embaixo: geralmente o entupimento está ali.');
        return r;
      }
    },
    {
      id: 'horta',
      titulo: 'Montar horta / vaso',
      palavras: ['horta', 'plantar', 'tempero', 'vaso', 'muda'],
      resolver(t) {
        const r = base(this);
        const qtd = quantidadeDe(t, 'vaso') || 1;
        r.itens.push({ sku: 'VASO30', qtd, motivo: 'Vaso de 30 cm com prato: tamanho bom para temperos.' });
        r.itens.push({ sku: 'TERRA', qtd: Math.ceil(qtd / 2), motivo: 'Terra já adubada: não precisa misturar nada.' });
        r.itens.push({ sku: 'SEMTEM', qtd: 1, motivo: 'Manjericão, salsa e cebolinha brotam fácil em apartamento.' });
        r.itens.push({ sku: 'REGADR', qtd: 1, motivo: 'Para regar sem encharcar.', opcional: true });
        r.mensagem = 'Sua horta de temperos:';
        r.dicas.push('Deixe em local com pelo menos 4 horas de sol por dia.');
        return r;
      }
    }
  ];

  function base(p) {
    return { projeto: p.id, titulo: p.titulo, mensagem: '', entendido: [], itens: [], opcoes: [], dicas: [], ajustes: [], alerta: null };
  }

  // ---------- busca genérica (quando não reconhece um projeto) ----------
  const STOP = new Set('quero preciso de da do das dos um uma para pra com sem que o a os as e em no na meu minha comprar tudo algo coisa fazer tem voces voce onde fica'.split(' '));
  function buscaLivre(t) {
    const termos = t.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w));
    const pont = DATA.PRODUTOS.map(p => {
      const alvo = norm(p.nome + ' ' + p.tags.join(' ') + ' ' + p.cat);
      let s = termos.reduce((acc, w) => acc + (alvo.includes(w.replace(/s$/, '')) ? 1 : 0), 0);
      if (s && alvo.includes(termos.join(' '))) s += 3;
      return { p, s };
    }).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6);
    const r = { projeto: 'busca', titulo: 'Produtos encontrados', mensagem: '', entendido: [], itens: [], opcoes: [], dicas: [], ajustes: [], alerta: null };
    if (pont.length) {
      r.mensagem = 'Não reconheci um projeto completo, mas encontrei estes produtos:';
      r.itens = pont.map(x => ({ sku: x.p.sku, qtd: 1, motivo: x.p.cat, opcional: true }));
    } else {
      r.projeto = 'nao_entendi';
      r.titulo = 'Vamos te ajudar';
      r.mensagem = 'Ainda não sei montar essa lista sozinho. Posso chamar um especialista da loja até você, ou você pode tentar descrever de outro jeito.';
    }
    return r;
  }

  // ---------- estoque: substitutos quando acaba ----------
  function substituto(p) {
    const cand = DATA.PRODUTOS.filter(x => x.sku !== p.sku && x.estoque > 0 && x.cat === p.cat && x.tags[0] === p.tags[0]);
    const alvo = p.tags.slice(1);
    cand.sort((a, b) => b.tags.filter(t => alvo.includes(t)).length - a.tags.filter(t => alvo.includes(t)).length || Math.abs(a.preco - p.preco) - Math.abs(b.preco - p.preco));
    return cand[0] || null;
  }

  function enriquecer(r) {
    r.itens = r.itens.filter(i => PROD[i.sku]).map(i => {
      const p = PROD[i.sku];
      const out = { ...i, produto: p };
      if (p.estoque <= 0) {
        const s = substituto(p);
        if (s) {
          out.semEstoque = { original: p };
          out.sku = s.sku; out.produto = s;
        } else {
          out.indisponivel = true;
        }
      }
      return out;
    });
    r.opcoes = (r.opcoes || []).filter(o => PROD[o.sku]).map(o => ({ ...o, produto: PROD[o.sku] }));
    return r;
  }

  // ---------- ponto de entrada ----------
  function entender(texto) {
    const t = norm(texto);
    if (!t) return null;
    let melhor = null, melhorScore = 0;
    for (const p of PROJETOS) {
      const s = p.palavras.reduce((acc, w) => acc + (t.includes(norm(w)) ? norm(w).length : 0), 0);
      if (s > melhorScore) { melhor = p; melhorScore = s; }
    }
    const r = melhor ? melhor.resolver(t) : buscaLivre(t);
    r.fonte = 'local';
    return enriquecer(r);
  }

  // Ordena itens pelo caminho na loja (corredor crescente, gôndola alternando)
  function rota(itens) {
    return [...itens].sort((a, b) => a.produto.corredor - b.produto.corredor ||
      (a.produto.corredor % 2 ? 1 : -1) * a.produto.gondola.localeCompare(b.produto.gondola));
  }

  const api = { entender, enriquecer, rota, norm, PROD, PROJETOS, DATA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FechouEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
