# PageSpeed celular — rodada de 2026-12-01

Relatório da rodada de desempenho da loja (home, listagem e produto). Separa **o que foi medido**, **o que foi
feito no tema** e **o que depende de outras pessoas** (container do GTM, conteúdo do editor, plataforma).
Pendências: [PENDENCIAS.md](../PENDENCIAS.md). PR: `perf/pagespeed-mobile`.

## 1. Como foi medido

- **Lighthouse 12.8.2 (CLI)**, celular padrão (Moto G Power emulado, 4G lento **simulado**), 3 rodadas por página,
  mediana. O PageSpeed Insights usa Lighthouse 13 nos servidores do Google; a API dele estava sem cota (429), então
  os números daqui **não são comparáveis 1:1** com os do PSI — compare mediana com mediana, na mesma ferramenta.
- Páginas: `/` (home), `/mascaras/` (listagem), `/produtos/cpap-automatico-dreamstation-com-umidificador-dreamstation-philips-respironics-sbipd/` (produto).
- **Atenção — domínio:** em 01/12, por volta das 14:30 UTC, duas cargas de `www.cpapfit.com.br` feitas deste computador
  vieram da **loja antiga (Climba / idcommerce)** — HTML, CSS e scripts da Climba, com 200. O DNS público (8.8.8.8,
  1.1.1.1, 9.9.9.9) já aponta só para a Nuvemshop (`cpapfit4.lojavirtualnuvem.com.br`, TTL 300 s). Essas rodadas foram
  descartadas. Hipótese (não confirmada): cache de DNS/conexão antiga. **Conferir se a Climba ainda responde pelo
  domínio** — se o PSI ou parte dos visitantes ainda caírem lá, as notas misturam as duas lojas.

### Antes (loja no ar, mediana de 3)

| Página | Nota | FCP | LCP | TBT | SI | CLS | Rodadas (nota) |
|---|---|---|---|---|---|---|---|
| Home | 42 | 2,9 s | 5,0 s | 2.302 ms | 7,9 s | 0,031 | 33 / 45 / 42 |
| Listagem | 42 | 2,9 s | 7,9 s | 1.077 ms | 6,7 s | 0,011 | 32 / 42 / 45 |
| Produto | 46 | 2,8 s | 4,5 s | 1.531 ms | 6,9 s | 0,002 | 50 / 46 / 43 |

Acessibilidade 97 / 94 / 100 · Boas práticas 75 nas três (cookies de terceiros do Google Ads e do Meta + o erro 404 do
stape.io no console — nenhum dos dois é do tema).

### Depois

Medido em 01/12 depois do deploy do PR #18 (mesmas URLs, mesma ferramenta, 3 rodadas, mediana). Conferido antes: cada
template carrega só o seu CSS (`qd-home`, `qd-plp`, `qd-pdp`, `qd-institucional`), todos com 200.

| Página | Nota | FCP | LCP | TBT | SI | CLS | Rodadas (nota) |
|---|---|---|---|---|---|---|---|
| Home | 74 | 2,7 s | 3,8 s | 318 ms | 4,4 s | 0,034 | 74 / 77 / 70 |
| Listagem | 53 | 2,8 s | 8,6 s | 454 ms | 6,7 s | 0,010 | 50 / 53 / 56 |
| Produto | 67 | 2,7 s | 4,1 s | 372 ms | 6,2 s | 0,002 | 66 / 69 / 67 |

**Essa subida não é do tema.** As mesmas tags (mesmo container, mesmos IDs) executaram ~3× mais rápido no "depois"
(GA4 ~620 → ~170 ms, Ads ~590 → ~170 ms na home) e a página inteira carregou mais rápido (carga real 4–5 s → 1,6–1,9 s):
o computador estava mais carregado nas rodadas de "antes", feitas junto com outros testes. Para o Lighthouse, que
simula a partir do que observou, isso muda tudo. O efeito que dá para atribuir ao tema é o do CSS que bloqueia a
renderização (estimativa do Lighthouse na home: ~340 → ~170 ms). A comparação justa é o **A/B de laboratório** da
seção 4 (~20 ms, dentro do ruído). No PageSpeed Insights a home ficou em 57 antes e depois do merge.

## 2. De onde vem o custo (mediana das 3 rodadas)

Tempo de execução de JS no thread principal (ms), por origem:

| Origem | Home | Listagem | Produto | O que é |
|---|---|---|---|---|
| **GTM + tags** (gtm.js, gtag GA4, gtag Ads, Meta, RD) | 2.180 | 1.330 | 1.930 | container `GTM-KP2VVCPZ` (integração da Nuvemshop) |
| **Plataforma Nuvemshop** `linkedstore-v2.js` | 1.280 | 400 | 500 | script da plataforma |
| **Documento** (parse do HTML + estilo/layout da página) + tarefas sem atribuição | 2.680 | 2.450 | 1.950 | HTML da plataforma/Ipanema com o CSS de todos — dividido entre plataforma e tema |
| **Ipanema (base)** `libraries-standalone.js` + `store.js` | 1.820 | 2.030 | 1.310 | JS do tema base (Swiper, lazysizes) — não mexemos (AGENTS.md) |
| **CPAP Fit** `app.js` | 290 | 140 | 90 | nosso JS; o trabalho dele em si é ~15 ms a 4× CPU (ver abaixo) |

Bloqueio de renderização: só o `tailwind.css` do tema aparece (Lighthouse estima 305–350 ms). O CSS do Ipanema
(`style-critical`, `style-utilities`) também bloqueia, mas já vem com preload.

**`app.js` por componente** (Chrome a 4× CPU, carga real, média de 2): cada `init*` leva 0–6 ms; total ~15 ms por
página. O custo atribuído ao `app.js` no Lighthouse é estilo/layout disparado na carga, não o nosso código.

### LCP — por que demora

- **Home:** o LCP é a foto do banner (`picture.qd-hero-picture img`, `fetchpriority="high"`, sem lazy). Ela é pedida
  cedo e baixa rápido (25 KB). Na simulação: TTFB ~0,8 s · espera ~1,1 s · download ~0,9 s · **atraso de renderização
  ~2,1 s**. Testando com Chrome real: a 1ª pintura só depende do CSS que bloqueia — atrasar `tailwind.css` 3 s leva o
  FCP para 3,5 s; atrasar `libraries-standalone.js`, `app.js` ou `linkedstore` não muda o FCP. O resto do atraso é a
  simulação contando o JS das tags que rodou antes da pintura (o mesmo efeito da rodada de outubro).
- **Listagem:** o LCP é o **banner de cookies do RD Station** (`div.cc-window`, vindo de
  `d335luupugsy2.cloudfront.net/scout/bundle.js`, carregado pelo RD via GTM). Ele entra tarde, por JS, e por ser o maior
  bloco de texto da tela vira o LCP (5,6–8,7 s de atraso na simulação). A loja **já tem** o aviso de cookies da
  plataforma — são dois avisos.
- **Produto:** o LCP é a foto do produto, pedida cedo (776 ms na carga real); a "espera" de ~2,3 s é a simulação
  enfileirando a imagem atrás do CSS.
- Uma das rodadas da home teve LCP de 18 s (1ª pintura real só em 7,4 s) — foi na mesma janela em que o domínio
  alternou com a Climba; três rastreamentos depois deram 1ª pintura em 0,5–0,65 s. Tratado como ponto fora da curva.

### Outros itens do relatório

| Item | Origem | Situação |
|---|---|---|
| Forced reflow | `libraries-standalone.js` (Ipanema), `app.js` (nav-more 23 ms; whatsapp-float) | **corrigido no `app.js`** |
| 3 animações não compostas | `transition: all .3s` do Ipanema (`--transition-normal`) anima o `z-index` das fotos do card | não mexido (mudaria a troca de imagem no hover); ver seção 6 |
| Erro no console (404) | `qawlrgzd.saf.stape.io/g/collect` (GTM server-side, PageView com dados do Meta CAPI) | **GTM** — ver seção 5 |
| Cache curto | `store.js`, `app.js`, `libraries-standalone.js` em `ftp-cdn.mitiendanube.com` (4 h); RD popups (0); Meta (20 min) | cabeçalhos da plataforma/terceiros — fora do tema |
| Imagens (KB a mais) | imagens da home vindas do jsDelivr; logos PNG | **conteúdo** — ver seção 6 |
| JS legado | Meta Pixel, Cloudflare Web Analytics | terceiros |
| HTML da listagem | 2,9 MB (260 KB gzip), ~640 KB só de indentação do Twig | ideia para outra rodada (seção 6) |

## 3. O que foi feito no tema

| Mudança | Arquivos | Por quê |
|---|---|---|
| **CSS por página.** `tailwind.css` virou o núcleo (header, card, rodapé, carrinho, utilitários `tw:`); `home`, `plp`, `pdp` e `institucional` viraram `qd-<nome>.css`, impressos pelo `layout.tpl` só nos templates que usam | `frontend/css-pages.mjs`, `frontend/build-css.mjs`, `frontend/inject.mjs`, `frontend/src/css/main.css`, `home.css`, `pdp.css`, `theme/layouts/layout.tpl` (gerado) | o CSS do tema bloqueia a 1ª pintura; a home esperava o CSS de listagem, produto e institucionais. CSS que bloqueia (gzip): home 21,5 → 13,6 KB · listagem 21,5 → 13,5 · produto 21,5 → 14,5 · Quem somos 21,5 → 17,4 · contato 21,5 → 14,0 |
| Variáveis `--qd-teal/dark/beige/grad-indigo`, `@keyframes qd-reveal` e as setas de carrossel (`.swiper-button-outside`) foram para o `main.css` | `main.css`, `home.css`, `pdp.css` | eram usadas fora do módulo onde estavam (ex.: `--qd-teal` no rodapé); com o CSS separado elas sumiriam nas outras páginas |
| `nav-more.js`: no celular não mexe mais em todos os itens do menu a cada carga | `frontend/src/js/components/nav-more.js` | forced reflow (23 ms) atribuído ao `app.js` |
| `whatsapp-float.js`: observa só a classe do `<body>` (modais) e da barra fixa, e mede no início do frame | `frontend/src/js/components/whatsapp-float.js` | antes observava a classe de **qualquer** elemento; o lazysizes/carrosséis mudam classes o tempo todo na carga e cada mudança medida layout |
| IDs únicos nos selects de variante da compra rápida (`variation_N_<produto>`) | `theme/snippets/product/product-variants.tpl` | o mesmo `variation_1` aparecia 49× na listagem, com `<label for>` — todo rótulo apontava para o 1º card. O `store.js` acha o select pelo `name` quando o id não bate |
| Fundo índigo atrás da foto dos banners "Linhas" (Resmed/Philips) | `frontend/src/css/home.css` | enquanto a foto (lazy) não carrega, o texto branco ficava sobre o placeholder cinza-claro: Lighthouse 1,07–1,11:1. Acessibilidade da home 97 → 100 no Lighthouse local. Muda só o fundo durante a carga; com a foto carregada é igual |
| Seta desativada da paginação sem `aria-label` (fica `aria-hidden`) | `frontend/src/js/components/plp.js` | `aria-label` em `<span>` sem papel é inválido (aria-prohibited-attr) |

**Visual: sem mudança.** Comparação do estilo calculado (`getComputedStyle` de cada elemento + `::before/::after`)
entre o CSS atual e o separado, na loja real: home, listagem, busca, produto, Quem somos, Nossas lojas, Política de
privacidade, contato, carrinho, 404, blog, login e cadastro, em 412 / 1024 / 1440 px — **0 diferenças** (fora a
animação de placeholder das imagens, que muda de quadro entre as duas cargas). A primeira passada achou as setas dos
relacionados na PDP (regra global que estava no `home.css`); corrigido e reconferido. O fundo dos banners "Linhas"
é a única diferença intencional (2 elementos, só visível antes da foto carregar).

Ficou de fora de propósito: mexer em `store.js`/`libraries-standalone.js` (Ipanema), carregar o CSS de forma
assíncrona (daria flash/layout shift), adiar GTM/tags pelo tema, checkout.

## 4. A/B de laboratório (tema isolado)

Mesmo HTML da loja (cópia de 01/12) com o CSS/JS do tema servidos localmente (gzip): **A = `main` atual**,
**B = este PR**. Lighthouse 12.8.2 com limitação **aplicada** (devtools: 4G lento + 4× CPU), tags de terceiros
bloqueadas nos dois lados, rodadas intercaladas A/B. Mede só o efeito do tema; não é a nota que o PSI vai mostrar.

Home, 3 rodadas de cada (intercaladas), mediana:

| Variante | Nota | FCP | LCP | TBT | CSS que bloqueia (transferido) |
|---|---|---|---|---|---|
| A — `main` | 100 | 1.474 ms | 1.492 ms | 54 ms | `tailwind.css` 22,0 KB |
| B — este PR | 100 | 1.457 ms | 1.470 ms | 63 ms | `tailwind.css` 10,6 KB + `qd-home.css` 3,6 KB |

**Leitura honesta:** −17 ms de FCP e −22 ms de LCP, dentro do ruído. O corte de ~35% do CSS que bloqueia é real,
mas com a conexão já aberta são ~8 KB (~45 ms no 4G lento) — sozinho não muda a nota. A estimativa do próprio
Lighthouse para o `tailwind.css` inteiro (305–350 ms) é o teto, não o ganho esperado. Listagem e produto não foram
medidos nesse A/B (cada rodada leva ~4 min com limitação aplicada); o corte de bytes lá é o mesmo (~8 KB).
TBT: o JS do tema já era pequeno (~15 ms de trabalho próprio); o ganho das correções de reflow não aparece acima do
ruído — o TBT da loja é das tags e da plataforma (seção 2).

**Teste funcional (A e B iguais)** — loja real, CSS/JS do tema trocados, chamadas de rede das tags bloqueadas (não
suja o Analytics), 412 px e 1440 px: menu, busca, listagem (grade, paginação, filtros), compra rápida com troca de
variante → `add_to_cart` no `dataLayer` (em B o select já com o id novo `variation_1_<produto>`), PDP com `view_item`,
COMPRAR → `add_to_cart` + painel do carrinho, carrinho com `view_cart`, "Iniciar compra" → `/checkout/v3/start/…`
(parou aí; nenhum pedido feito). Nenhum erro de console do tema em A nem em B (só os pedidos bloqueados de propósito).
O único "falhou" foi o meu script tentando abrir o filtro no desktop pelo botão do celular (igual em A e B).

## 5. Container GTM / apps — para quem administra (não alterado)

Custos medidos na home (mediana de 3, Lighthouse celular). Em todas as recomendações as conversões, o `add_to_cart`
e o `purchase` continuam: os eventos ficam no `dataLayer` até as tags carregarem.

| # | Tag / app | Custo medido (home) | Recomendação |
|---|---|---|---|
| 1 | **GA4** `gtag/js?id=G-QK2S6LT9LR` | 621 ms de JS, 611 ms em tarefas longas, 180 KB | Disparar a tag de configuração em **"Janela carregada"** (não "Inicialização"/"Todas as páginas"). Eventos de e-commerce (`view_item`, `add_to_cart`, `begin_checkout`, `purchase`) seguem por "Evento personalizado". |
| 2 | **Google Ads** `gtag/js?id=AW-987605686` | 587 ms, 583 ms, 166 KB | Mesmo gatilho "Janela carregada" para remarketing/tag base; conversões continuam por evento. |
| 3 | **Dois gtag.js** (GA4 e Ads, ~170 KB cada) | 2 downloads e 2 execuções | Usar **uma** Google tag para os dois destinos (Ads como destino da tag do Google / tag do Google com os dois IDs). Corta um download e uma execução inteiros. |
| 4 | **RD Station** (loader + popups + cookies) | 172 ms, 85 KB; o **banner de cookies do RD é o LCP da listagem** | (a) desligar o banner LGPD do RD — a Nuvemshop já mostra o aviso de cookies (hoje aparecem dois); (b) popups só nas páginas onde há campanha, e com gatilho após a carga. |
| 5 | **Meta Pixel** `fbevents.js` | 301 ms, 150 KB | Gatilho "Janela carregada" para o PageView; `ViewContent`/`AddToCart`/`Purchase` por evento. |
| 6 | **stape.io** `qawlrgzd.saf.stape.io/g/collect` | **404 em todas as páginas** (erro no console; Boas práticas) | O endpoint do GTM server-side não existe/está mal configurado: o PageView com dados do **Meta CAPI** enviado por ele **está se perdendo**. Corrigir a URL do servidor (ou remover a tag) e conferir no stape. |

Ordem sugerida: 6 (é perda de dados), 4a, 1–3, 5. Conferir cada mudança no Preview do GTM e no PageSpeed (3 rodadas).

## 6. O que o tema não resolve (e por quê)

- **Plataforma:** `linkedstore-v2.js` (~0,3–1,5 s de JS por página), o HTML (com o JSON de variantes de cada card),
  cache de 4 h em `ftp-cdn.mitiendanube.com`, o aviso de cookies próprio e o Cloudflare Web Analytics vêm da Nuvemshop.
- **Ipanema:** `libraries-standalone.js` é carregado de forma bloqueante no fim do `<body>` pelo próprio tema base
  (o `store.js` e scripts inline dependem dele); a transição `all .3s` das fotos do card (z-index animado) é do CSS base.
- **Conteúdo (editor):** as imagens da home (`asset:` no jsDelivr) não têm tamanhos — o `srcset` repete o mesmo
  arquivo de 50w a 1920w, então o celular baixa a versão grande. Subir na biblioteca de mídia da Nuvemshop gera webp
  em vários tamanhos (o `qd-hero-picture.tpl` já usa isso quando a imagem é `@media-lib`). Logo da Resmed no hero:
  PNG 519×115 (19 KB) baixado junto com a foto do banner.
- **Contraste (decidir com o Figma):** a marca no card no celular usa `--qd-ink` com opacidade .6 → #929290 sobre
  #fefdfc (3,06:1, mínimo 4,5:1). Não alterado porque pode ser o valor do Figma.
  O alerta do banner "Linha Philips" (texto branco sobre um degradê índigo no `::after`, que o verificador não
  enxerga) foi resolvido no tema: ver seção 3.
- **Próxima rodada possível no tema:** o HTML da listagem tem 2,9 MB (60 cards, ~640 KB só de indentação). Controle de
  espaço do Twig (`{%-`) nos snippets do card reduziria o download e o parse.

### Por que o CrUX (campo) passa e o laboratório reprova

O CrUX mede **visitantes reais nos últimos 28 dias** (LCP 1,3 s, INP 142 ms, CLS 0): aparelhos e redes melhores que
o Moto G em 4G lento simulado, visitas repetidas com cache, e — nesta virada de plataforma — dados que ainda incluem a
loja antiga. O laboratório simula um aparelho fraco numa rede ruim, sem cache, e soma todo o JS das tags antes da 1ª
pintura; por isso a nota oscila (rodadas de 32 a 50 sem mudar nada). Para o Google (ranqueamento) vale o dado de
campo, que está aprovado; a nota de laboratório serve para achar onde está o custo — e a maior parte dele está nas tags
(seção 5) e na plataforma, não no tema.

## 7. Comandos

```bash
cd frontend && npm ci && npm run lint && npm run build
lighthouse <url> --only-categories=performance,accessibility,best-practices --output=json \
  --chrome-flags="--headless=new" --max-wait-for-load=60000   # 3× por página, mediana
```
