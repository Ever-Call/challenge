/*
 * Fechou — catálogo de demonstração da loja.
 * Em produção estes dados viriam da API de estoque da loja (integração de 72h).
 * Cada produto tem: sku, nome, preco, corredor, gondola, estoque, cat, tags.
 */
(function (root) {
  const LOJA = {
    nome: 'Loja Demonstração',
    corredores: 20,
    gondolas: ['A', 'B', 'C', 'D']
  };

  const PRODUTOS = [
    // Prateleiras e fixação
    { sku: 'PRA060B', nome: 'Prateleira MDF branca 60 cm', preco: 39.9, corredor: 8, gondola: 'C', estoque: 14, cat: 'Organização', tags: ['prateleira', 'nicho', '60'] },
    { sku: 'PRA080B', nome: 'Prateleira MDF branca 80 cm', preco: 49.9, corredor: 8, gondola: 'C', estoque: 9, cat: 'Organização', tags: ['prateleira', '80'] },
    { sku: 'PRA100B', nome: 'Prateleira MDF branca 100 cm', preco: 64.9, corredor: 8, gondola: 'C', estoque: 0, cat: 'Organização', tags: ['prateleira', '100'] },
    { sku: 'PRA100M', nome: 'Prateleira MDF madeirada 100 cm', preco: 69.9, corredor: 8, gondola: 'D', estoque: 6, cat: 'Organização', tags: ['prateleira', '100'] },
    { sku: 'SUPL15', nome: 'Suporte em L 15 cm (par)', preco: 12.9, corredor: 12, gondola: 'B', estoque: 40, cat: 'Ferragens', tags: ['suporte', 'mao francesa', 'cantoneira'] },
    { sku: 'BUC8KIT', nome: 'Parafusos com bucha nº 8 (kit 10)', preco: 8.9, corredor: 12, gondola: 'A', estoque: 55, cat: 'Fixação', tags: ['bucha', 'parafuso', 'alvenaria'] },
    { sku: 'BUCDRY', nome: 'Bucha para drywall basculante (kit 6)', preco: 18.9, corredor: 12, gondola: 'A', estoque: 22, cat: 'Fixação', tags: ['bucha', 'drywall', 'gesso'] },
    { sku: 'PARMAD', nome: 'Parafuso para madeira 4x40 (kit 20)', preco: 7.5, corredor: 12, gondola: 'A', estoque: 30, cat: 'Fixação', tags: ['parafuso', 'madeira'] },
    { sku: 'BROW8', nome: 'Broca de vídea 8 mm para alvenaria', preco: 11.9, corredor: 13, gondola: 'B', estoque: 25, cat: 'Ferramentas', tags: ['broca', 'videa', 'alvenaria'] },
    { sku: 'NIVBOL', nome: 'Nível de bolha 30 cm', preco: 24.9, corredor: 15, gondola: 'D', estoque: 18, cat: 'Ferramentas', tags: ['nivel', 'bolha'] },
    { sku: 'TRENA5', nome: 'Trena 5 m', preco: 19.9, corredor: 15, gondola: 'C', estoque: 20, cat: 'Ferramentas', tags: ['trena', 'medir'] },
    { sku: 'FURAD', nome: 'Furadeira de impacto 650 W', preco: 189.9, corredor: 14, gondola: 'A', estoque: 7, cat: 'Ferramentas', tags: ['furadeira', 'furar'] },

    // Quadros / pendurar
    { sku: 'GANADE', nome: 'Gancho adesivo para quadros (kit 4) — sem furar', preco: 29.9, corredor: 11, gondola: 'C', estoque: 16, cat: 'Fixação', tags: ['adesivo', 'sem furar', 'quadro'] },
    { sku: 'GANQUA', nome: 'Gancho para quadro com prego (kit 10)', preco: 6.9, corredor: 12, gondola: 'A', estoque: 35, cat: 'Fixação', tags: ['gancho', 'prego', 'quadro'] },
    { sku: 'MARTEL', nome: 'Martelo unha 23 mm', preco: 34.9, corredor: 15, gondola: 'B', estoque: 12, cat: 'Ferramentas', tags: ['martelo'] },

    // Umidificadores (demonstração 2)
    { sku: 'UMIESS', nome: 'Umidificador ultrassônico Essencial 2,2 L', preco: 149, corredor: 18, gondola: 'B', estoque: 8, cat: 'Climatização', tags: ['umidificador', 'ultrassonico'], desc: 'Ultrassônico com filtro antiácaro. Bom custo-benefício.' },
    { sku: 'UMICON', nome: 'Umidificador ultrassônico Conforto 3 L com higrômetro', preco: 249, corredor: 18, gondola: 'B', estoque: 5, cat: 'Climatização', tags: ['umidificador', 'ultrassonico'], desc: 'Mede a umidade do ar sozinho e desliga ao atingir o nível ideal.' },
    { sku: 'UMIPRE', nome: 'Umidificador ultrassônico Premium 4 L silencioso', preco: 349, corredor: 18, gondola: 'B', estoque: 3, cat: 'Climatização', tags: ['umidificador', 'ultrassonico'], desc: 'Silencioso (< 26 dB), luz noturna e timer. Feito para quarto de criança.' },
    { sku: 'ESSEUC', nome: 'Essência de eucalipto para umidificador 30 ml', preco: 19.9, corredor: 18, gondola: 'D', estoque: 26, cat: 'Climatização', tags: ['essencia', 'eucalipto'] },

    // Torneira / hidráulica
    { sku: 'TORCOZ', nome: 'Torneira de cozinha bica alta cromada', preco: 129.9, corredor: 4, gondola: 'B', estoque: 10, cat: 'Hidráulica', tags: ['torneira', 'cozinha', 'pia'] },
    { sku: 'TORBAN', nome: 'Torneira de banheiro para lavatório cromada', preco: 89.9, corredor: 4, gondola: 'A', estoque: 12, cat: 'Hidráulica', tags: ['torneira', 'banheiro', 'lavatorio'] },
    { sku: 'REPTOR', nome: 'Reparo de vedação para torneira 1/2" (universal)', preco: 14.9, corredor: 4, gondola: 'D', estoque: 30, cat: 'Hidráulica', tags: ['reparo', 'vedacao', 'pingando'] },
    { sku: 'VEDROS', nome: 'Fita veda rosca 18 mm x 25 m', preco: 6.9, corredor: 5, gondola: 'A', estoque: 60, cat: 'Hidráulica', tags: ['veda rosca', 'fita'] },
    { sku: 'FLEX40', nome: 'Engate flexível 40 cm', preco: 16.9, corredor: 5, gondola: 'B', estoque: 28, cat: 'Hidráulica', tags: ['flexivel', 'engate', 'mangueira'] },
    { sku: 'CHAAJU', nome: 'Chave ajustável 10"', preco: 39.9, corredor: 15, gondola: 'B', estoque: 11, cat: 'Ferramentas', tags: ['chave', 'inglesa', 'ajustavel'] },

    // Desentupir
    { sku: 'DESPIA', nome: 'Desentupidor de pia', preco: 14.9, corredor: 5, gondola: 'C', estoque: 20, cat: 'Hidráulica', tags: ['desentupidor', 'entupida'] },
    { sku: 'SIFUNI', nome: 'Sifão sanfonado universal', preco: 19.9, corredor: 5, gondola: 'C', estoque: 18, cat: 'Hidráulica', tags: ['sifao'] },
    { sku: 'LUVBOR', nome: 'Luva de borracha multiuso (par)', preco: 9.9, corredor: 6, gondola: 'A', estoque: 40, cat: 'Limpeza', tags: ['luva'] },

    // Pintura
    { sku: 'TINBR36', nome: 'Tinta acrílica fosca branca 3,6 L', preco: 119.9, corredor: 2, gondola: 'A', estoque: 24, cat: 'Pintura', tags: ['tinta', 'branca', 'acrilica'] },
    { sku: 'TINCO36', nome: 'Tinta acrílica fosca cor (máquina de cores) 3,6 L', preco: 139.9, corredor: 2, gondola: 'B', estoque: 99, cat: 'Pintura', tags: ['tinta', 'cor'] },
    { sku: 'ROLO23', nome: 'Rolo de lã 23 cm com cabo', preco: 29.9, corredor: 2, gondola: 'C', estoque: 20, cat: 'Pintura', tags: ['rolo'] },
    { sku: 'BANDEJ', nome: 'Bandeja para pintura', preco: 12.9, corredor: 2, gondola: 'C', estoque: 25, cat: 'Pintura', tags: ['bandeja'] },
    { sku: 'TRINCH', nome: 'Trincha 2" para cantos', preco: 9.9, corredor: 2, gondola: 'C', estoque: 30, cat: 'Pintura', tags: ['trincha', 'pincel'] },
    { sku: 'FITCRE', nome: 'Fita crepe 48 mm x 50 m', preco: 13.9, corredor: 2, gondola: 'D', estoque: 35, cat: 'Pintura', tags: ['fita crepe'] },
    { sku: 'LONA', nome: 'Lona plástica 4 x 5 m', preco: 15.9, corredor: 2, gondola: 'D', estoque: 22, cat: 'Pintura', tags: ['lona', 'proteger piso'] },
    { sku: 'LIXA120', nome: 'Lixa para parede grão 120 (5 un.)', preco: 7.9, corredor: 3, gondola: 'A', estoque: 50, cat: 'Pintura', tags: ['lixa'] },
    { sku: 'MASCOR', nome: 'Massa corrida 1,5 kg', preco: 24.9, corredor: 3, gondola: 'A', estoque: 15, cat: 'Pintura', tags: ['massa corrida', 'buraco', 'reboco'] },

    // Chuveiro / elétrica
    { sku: 'CHU220', nome: 'Chuveiro elétrico 7500 W — 220 V', preco: 109.9, corredor: 9, gondola: 'A', estoque: 9, cat: 'Elétrica', tags: ['chuveiro', '220'] },
    { sku: 'CHU127', nome: 'Chuveiro elétrico 5500 W — 127 V', preco: 99.9, corredor: 9, gondola: 'A', estoque: 7, cat: 'Elétrica', tags: ['chuveiro', '127', '110'] },
    { sku: 'CONBOR', nome: 'Conector borne de porcelana para chuveiro', preco: 9.9, corredor: 9, gondola: 'B', estoque: 30, cat: 'Elétrica', tags: ['conector', 'borne'] },
    { sku: 'FITISO', nome: 'Fita isolante 19 mm x 10 m', preco: 5.9, corredor: 10, gondola: 'A', estoque: 50, cat: 'Elétrica', tags: ['fita isolante'] },
    { sku: 'TESTEN', nome: 'Chave teste de tensão', preco: 14.9, corredor: 10, gondola: 'B', estoque: 18, cat: 'Elétrica', tags: ['chave teste', 'tensao'] },

    // Iluminação
    { sku: 'LEDE27', nome: 'Lâmpada LED bulbo 9 W E27 luz branca', preco: 9.9, corredor: 10, gondola: 'C', estoque: 80, cat: 'Iluminação', tags: ['lampada', 'led', 'branca', 'e27'] },
    { sku: 'LEDQUE', nome: 'Lâmpada LED bulbo 9 W E27 luz amarela (quente)', preco: 9.9, corredor: 10, gondola: 'C', estoque: 60, cat: 'Iluminação', tags: ['lampada', 'led', 'amarela', 'quente'] },

    // Banheiro — silicone
    { sku: 'SILACE', nome: 'Silicone acético incolor antimofo 280 g', preco: 24.9, corredor: 6, gondola: 'C', estoque: 20, cat: 'Vedação', tags: ['silicone', 'box', 'vedar'] },
    { sku: 'APLSIL', nome: 'Aplicador (pistola) para silicone', preco: 19.9, corredor: 6, gondola: 'C', estoque: 14, cat: 'Vedação', tags: ['aplicador', 'pistola'] },
    { sku: 'ESTILE', nome: 'Estilete profissional 18 mm', preco: 12.9, corredor: 15, gondola: 'A', estoque: 26, cat: 'Ferramentas', tags: ['estilete'] },

    // Jardim
    { sku: 'VASO30', nome: 'Vaso plástico 30 cm com prato', preco: 22.9, corredor: 19, gondola: 'A', estoque: 30, cat: 'Jardim', tags: ['vaso'] },
    { sku: 'TERRA', nome: 'Terra vegetal adubada 20 kg', preco: 17.9, corredor: 19, gondola: 'B', estoque: 40, cat: 'Jardim', tags: ['terra', 'adubo'] },
    { sku: 'SEMTEM', nome: 'Kit sementes de temperos (manjericão, salsa, cebolinha)', preco: 12.9, corredor: 19, gondola: 'C', estoque: 25, cat: 'Jardim', tags: ['semente', 'tempero', 'horta'] },
    { sku: 'REGADR', nome: 'Regador 5 L', preco: 19.9, corredor: 19, gondola: 'D', estoque: 15, cat: 'Jardim', tags: ['regador'] }
  ];

  const data = { LOJA, PRODUTOS };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.FECHOU_DATA = data;
})(typeof window !== 'undefined' ? window : globalThis);
