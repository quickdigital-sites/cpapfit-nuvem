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

/**
 * Nome da forma de pagamento ao lado do preço com desconto (BUG-005), mesma regra do Twig
 * (snippets/payments/qd-payment-discount-label.tpl): Pix e Boleto com o % mostrado → "Pix ou Boleto";
 * só um deles → o nome dele; nenhum → fallback.
 */
export function paymentDiscountLabel(pct, pix, boleto, fallback) {
  const hasPix = pct > 0 && pix === pct;
  const hasBoleto = pct > 0 && boleto === pct;
  if (hasPix && hasBoleto) return "Pix ou Boleto";
  if (hasPix) return "Pix";
  if (hasBoleto) return "Boleto";
  return fallback;
}

/** No carrinho: o desconto que vale para todos os produtos (o menor), sem brindes; null se não há dados. */
function cartLabel(pct) {
  const rows = [...document.querySelectorAll(".js-ajax-cart-list")]
    .find((list) => list.querySelector(".js-cart-item[data-qd-pay-pix]"))
    ?.querySelectorAll('.js-cart-item[data-qd-pay-pix]:not([data-gift="true"])');
  if (!rows?.length) return null;
  let pix = Infinity;
  let boleto = Infinity;
  rows.forEach((row) => {
    pix = Math.min(pix, parseFloat(row.dataset.qdPayPix) || 0);
    boleto = Math.min(boleto, parseFloat(row.dataset.qdPayBoleto) || 0);
  });
  return paymentDiscountLabel(pct, pix, boleto, "Pix");
}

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
 * "Ou R$ X com Pix" do carrinho (lateral e página /comprar) — BUG-004.2 (valor) e BUG-005 (nome).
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

    // nome que o Twig calculou: vale enquanto as linhas do carrinho não trazem os data-qd-pay-*
    const fallbackName = box.querySelector(".js-payment-discount-name-cart")?.textContent.trim() || "Pix";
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
        // a plataforma escreve ali o nome do maxPaymentDiscount (um só, ex.: "Boleto" quando empata com o Pix)
        const name = box.querySelector(".js-payment-discount-name-cart");
        const label = cartLabel(pct) ?? fallbackName;
        if (name && name.textContent.trim() !== label) name.textContent = label;
        if (box.style.display === "none") box.style.display = "";
      } else if (box.style.display !== "none") {
        box.style.display = "none";
      }
      busy = false;
    };

    const opts = { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["style"] };
    new MutationObserver(sync).observe(totalEl, opts);
    new MutationObserver(sync).observe(box, opts);
    // produto entrando ou saindo do carrinho muda o nome ("Pix ou Boleto" ↔ "Pix")
    document.querySelectorAll(".js-ajax-cart-list").forEach((list) => new MutationObserver(sync).observe(list, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["data-qd-pay-pix", "data-qd-pay-boleto", "data-gift"],
    }));
    sync();
    // a plataforma monta LS.data.cart e o frete salvo depois: refaz quando a página termina de carregar
    if (document.readyState !== "complete") window.addEventListener("load", sync, { once: true });
    document.addEventListener("DOMContentLoaded", sync, { once: true });
  });
}
