/**
 * Preço no Pix da página de produto acompanhando a variação escolhida.
 * O tema calcula o primeiro valor (snippets/payments/payment-discount-price.tpl, data-qd-pix-percent),
 * mas ao trocar de variação o JS da plataforma reescreve o preço com o desconto que ela mesma tem —
 * zero, com o Mercado Pago — e esconde a linha. Aqui o preço no Pix é refeito a partir do preço exibido.
 */
const toNumber = (text) => {
  const digits = String(text || "").replace(/[^\d,]/g, "").replace(",", ".");
  const n = parseFloat(digits);
  return Number.isFinite(n) ? n : null;
};
const toMoney = (n) => "R$" + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function initPixPrice() {
  const detail = document.querySelector(".js-product-detail");
  const box = detail?.querySelector(".js-payment-discount-price-product-container[data-qd-pix-percent]");
  const priceEl = detail?.querySelector(".js-price-display");
  if (!box || !priceEl) return;
  const pct = parseFloat(box.dataset.qdPixPercent);
  const target = box.querySelector(".js-payment-discount-price-product");
  if (!(pct > 0) || !target) return;

  let busy = false;
  const sync = () => {
    if (busy) return;
    busy = true;
    const price = toNumber(priceEl.textContent);
    const priceVisible = priceEl.style.display !== "none" && price > 0;
    if (priceVisible) {
      const value = toMoney(Math.round(price * (100 - pct)) / 100);
      if (target.textContent.trim() !== value) target.textContent = value;
      if (box.style.display === "none") box.style.display = "";
    } else if (box.style.display !== "none") {
      box.style.display = "none";
    }
    busy = false;
  };

  const opts = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["style"] };
  new MutationObserver(sync).observe(priceEl, opts);
  new MutationObserver(sync).observe(box, opts);
  sync();
}

/**
 * "Ou R$ X com Pix" do carrinho (lateral e página /comprar) — BUG-004.2.
 * O JS da plataforma escreve ali cart.max_payment_discount.price + frete, e com o Mercado Pago esse valor
 * considera só o 1º produto. Aqui: (produtos − descontos) × (1 − %Pix) + frete, refeito a cada mudança.
 * - Produtos: LS.data.cart.total (centavos, sem frete), que a plataforma atualiza a cada mudança no carrinho.
 * - Frete: o que a plataforma somou no total exibido (.js-cart-total) — total exibido − produtos.
 * O % vem do Twig (data-qd-pix-percent, campo "Desconto no Pix" das configurações do tema).
 */
export function initCartPixPrice() {
  document.querySelectorAll(".js-cart-total-container").forEach((wrap) => {
    const box = wrap.querySelector(".js-payment-discount-price-cart-container[data-qd-pix-percent]");
    const priceEl = box?.querySelector(".js-payment-discount-price-cart");
    const totalEl = wrap.querySelector(".js-cart-total");
    const pct = parseFloat(box?.dataset.qdPixPercent);
    if (!priceEl || !totalEl || !(pct > 0)) return;

    let busy = false;
    const sync = () => {
      if (busy) return;
      busy = true;
      // LS.data.cart só é preenchido pela plataforma depois deste script; até lá vale o total que o Twig
      // imprime (.js-subtotal-price data-priceraw = cart.total, centavos, sem frete)
      let cents = window.LS?.data?.cart?.total;
      if (!Number.isFinite(cents)) cents = parseFloat(document.querySelector(".js-subtotal-price")?.dataset.priceraw);
      const products = Number.isFinite(cents) ? cents / 100 : null;
      if (products === null) {
        busy = false;
        return; // ainda sem dado: não esconde nem mexe no que o Twig mostrou
      }
      const shown = toNumber(totalEl.textContent);
      const shipping = shown !== null && products !== null ? Math.max(0, shown - products) : 0;
      if (products > 0) {
        const pixProducts = Math.round(products * (100 - pct)) / 100;
        const value = toMoney(Math.round((pixProducts + shipping) * 100) / 100);
        // Mantém a conta da plataforma (LS.addToTotal: priceraw/100 + frete) certa na próxima atualização
        const raw = String(Math.round(pixProducts * 100));
        if (priceEl.getAttribute("data-priceraw-without-shipping") !== raw) {
          priceEl.setAttribute("data-priceraw-without-shipping", raw);
        }
        if (priceEl.textContent.trim() !== value) priceEl.textContent = value;
        const name = box.querySelector(".js-payment-discount-name-cart");
        if (name && name.textContent !== "Pix") name.textContent = "Pix";
        if (box.style.display === "none") box.style.display = "";
      } else if (box.style.display !== "none") {
        box.style.display = "none";
      }
      busy = false;
    };

    const opts = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["style"] };
    new MutationObserver(sync).observe(totalEl, opts);
    new MutationObserver(sync).observe(box, opts);
    sync();
    // a plataforma monta LS.data.cart e o frete salvo depois: refaz quando a página termina de carregar
    if (document.readyState !== "complete") window.addEventListener("load", sync, { once: true });
    document.addEventListener("DOMContentLoaded", sync, { once: true });
  });
}
