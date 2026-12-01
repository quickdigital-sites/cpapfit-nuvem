/**
 * CSS por página: módulos de src/css usados por um template só viram um arquivo próprio
 * (theme/static/css/qd-<nome>.css), carregado pelo layout.tpl apenas nos templates listados.
 *
 * Motivo (PageSpeed, 2026-12-01): o CSS do tema bloqueia a 1ª pintura. Com tudo num tailwind.css só,
 * a home esperava também o CSS de listagem, produto e institucionais (~11KB gzip de ~21KB).
 * O núcleo (tailwind.css = main.css: header, card de produto, rodapé, carrinho, utilitários) continua
 * em todas as páginas. Os arquivos de página vêm DEPOIS dele no <head>.
 *
 * Ao criar um módulo de página novo: adicione aqui (build:css e inject.mjs leem esta lista) e confira
 * que variáveis/@keyframes que outras páginas usam estão no main.css, não no módulo.
 * `templates` = valor de {{ template }} na Nuvemshop (é o que vira a classe template-* do <body>).
 */
export const CSS_PAGES = [
  // "page" também: Quem somos reaproveita as seções da home (categorias, serviços, vídeos, marcas)
  { name: "home", src: "src/css/home.css", templates: ["home", "page"] },
  { name: "plp", src: "src/css/plp.css", templates: ["category", "search"] },
  { name: "pdp", src: "src/css/pdp.css", templates: ["product"] },
  { name: "institucional", src: "src/css/institucional.css", templates: ["page", "contact"] },
];

export const pageCssOut = (name) => `../theme/static/css/qd-${name}.css`;
