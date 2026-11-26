# Fechou: a compra certa, de primeira

MVP da Sprint 2 do Challenge FIAP 2026 (Leroy Merlin), na trilha **Experiência em Loja: otimização da jornada do cliente em loja com IA**.

O cliente diz o que quer fazer, com as palavras dele. O Fechou entende o projeto e aplica o conhecimento técnico de um vendedor experiente. Depois consulta o estoque e devolve a lista completa, com o corredor e a gôndola de cada item. O cliente segue a rota no mapa, paga no app e sai pela saída expressa.

## Funcionalidades

| Tela | O que faz | Dor do desafio que resolve |
|---|---|---|
| **Perguntar** | Texto livre ou voz (pt-BR). Mostra o que o Fechou entendeu, os itens com o motivo de cada um, o estoque e o local na loja. Tem botões para refinar o pedido ("Minha parede é drywall"). | Assimetria de informação; linguagem técnica |
| **Opções** | Quando o cliente precisa escolher (ex.: 3 umidificadores), mostra uma comparação simples com a recomendação marcada | Cliente que não sabe o que comprar |
| **Estoque** | Se um produto acabou, troca automaticamente pelo equivalente disponível e avisa o cliente | Inconsistência de gama |
| **Mapa** | Rota numerada da entrada até a saída expressa, com "Peguei" para marcar o progresso | Problema do "último metro" |
| **Pagamento** | Pix ou cartão já cadastrado na conta da loja (simulado), com código e QR para a saída expressa | Fila e tempo perdido |
| **Especialista** | Chama um vendedor com senha quando o Fechou não resolve sozinho | Inércia do suporte |
| **Loja** | Relatório para a loja: perguntas, conversão, projetos mais pedidos, itens procurados sem estoque e o que o Fechou ainda não sabe responder | Dados para a gestão da loja |

Projetos que o motor local já entende: prateleira (tamanho e tipo de parede), umidificador, torneira (pingando ou troca), pintura (calcula os litros pela área), chuveiro (voltagem), lâmpada, quadro (com ou sem furar), silicone, desentupir pia e horta. Para outros pedidos, ele faz uma busca no catálogo ou chama um especialista.

## Tecnologias

- HTML, CSS e JavaScript puro (sem framework e sem etapa de build)
- `localStorage` para guardar a lista, os pedidos e o relatório no aparelho
- Web Speech API para a entrada por voz
- **Opcional:** Google Gemini, chamado por uma função serverless da Vercel (`api/chat.js`). A IA só pode escolher produtos que existem no catálogo, e o servidor descarta qualquer SKU desconhecido. Se a chave não estiver configurada, ou se a IA falhar, o app usa automaticamente o motor local (`js/engine.js`).

## Estrutura

```
index.html        página única (SPA com rotas por #hash)
styles.css        estilos (mobile-first)
js/data.js        catálogo da loja de demonstração (corredor, gôndola, estoque)
js/engine.js      motor de recomendação local (regras de especialista)
js/app.js         interface, mapa, pagamento e painel
api/chat.js       integração opcional com o Gemini (Vercel Function)
assets/icon.svg   ícone
```

## Rodar localmente

Como o app usa `fetch`, abra com um servidor local e não com duplo clique no arquivo:

```bash
npx serve .
# ou
python -m http.server 8000
```

Depois acesse http://localhost:3000 (ou :8000). A função `api/chat.js` só roda na Vercel ou com `npx vercel dev`.

## Deploy na Vercel

1. Suba esta pasta para um repositório no GitHub.
2. Em vercel.com, clique em **Add New → Project** e importe o repositório.
3. Framework Preset: **Other**. Não precisa de build command nem de output directory.
4. Clique em **Deploy**. O link gerado (`https://<nome>.vercel.app`) é o que vai no PDF da entrega.

Para ativar a IA (opcional), vá em **Settings → Environment Variables**:
- `GEMINI_API_KEY`: chave gerada em https://aistudio.google.com/apikey
- `GEMINI_MODEL` (opcional): o padrão é `gemini-2.5-flash`

Depois faça um **Redeploy**. Quando a IA responde, a resposta mostra o selo "Respondido por IA (Gemini)".

## Observações

- Os preços, o estoque e o layout são de uma **loja de demonstração**. Em produção, viriam da API de estoque da loja.
- O pagamento é **simulado**: nenhum valor é cobrado e nenhum dado de cartão é pedido.

## Roteiro sugerido para o vídeo (até 3 min)

1. **Dor (20 s):** o cliente entra decidido e sai de mãos vazias por falta de orientação.
2. **Demo 1 (50 s):** "quero instalar uma prateleira de 60 cm na parede de alvenaria". Mostre que o app pediu a bucha e a broca de vídea, e toque em "Minha parede é drywall" para ver a lista mudar.
3. **Demo 2 (35 s):** "o médico mandou comprar umidificador para o meu filho". Mostre as 3 opções e a recomendação.
4. **Rota e pagamento (35 s):** adicione à lista, abra o mapa, marque "Peguei", pague com Pix e mostre o código da saída expressa.
5. **Loja (20 s):** mostre o relatório de uso.
6. **Fechamento (20 s):** "Fechou. A compra certa, de primeira." e os nomes do grupo.
