/**
 * Telefone nos formulários (cadastro, Fale conosco, "Avise-me quando chegar") — BUG-003.
 *
 * O RD Station exige o campo "phone" (→ "Telefone principal") em E.164: +5548999998888.
 * O cliente digita com máscara amigável "(48) 99999-9999" (10 ou 11 números com DDD).
 *
 * Como o RD lê o formulário: o script do RD (rd-js-integration, carregado pelo GTM) põe um listener de
 * CLIQUE em fase de captura no botão de envio e lê os campos nesse clique, antes do evento submit, e só
 * envia se form.checkValidity() passar. Por isso a troca para E.164 acontece num listener de clique em
 * captura no window, que roda antes do listener do RD no botão.
 *
 * Marcação: <input name="phone" data-qd-phone="e164|mask">
 *  - "e164": o valor normalizado também vai para a Nuvemshop (Fale conosco, Avise-me).
 *  - "mask": o RD recebe E.164, mas no submit o campo volta para a máscara antes de o navegador montar os
 *    dados — a Nuvemshop recebe "(48) 99999-9999" como sempre recebeu (cadastro: não deu para confirmar
 *    se a validação da plataforma aceita "+55...", ver PENDENCIAS).
 */

export const PHONE_ERROR = "Informe o telefone com DDD: 10 ou 11 números, ex.: (48) 99999-9999.";

/** Só os números nacionais (DDD + número): tira 0 à esquerda e o 55 do país. Não corta o excesso. */
export function nationalDigits(raw) {
  const text = String(raw ?? "");
  let d = text.replace(/\D/g, "");
  d = d.replace(/^0+/, "");
  // 55 é o país quando veio com "+" ou quando sobra número (12–13 dígitos); com 10–11 pode ser o DDD 55 (RS)
  if (d.startsWith("55") && (/^\s*\+/.test(text) || d.length > 11)) d = d.slice(2).replace(/^0+/, "");
  return d;
}

/** "+55" + DDD + número, ou null se não tiver 10 ou 11 números. */
export function toE164(raw) {
  const d = nationalDigits(raw);
  return d.length === 10 || d.length === 11 ? "+55" + d : null;
}

/** Máscara durante a digitação: (48) 3222-1111 / (48) 99999-1111, parcial enquanto digita. */
export function formatPhone(raw) {
  const d = nationalDigits(raw).slice(0, 11);
  if (!d) return "";
  if (d.length <= 2) return "(" + d;
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  const split = d.length === 11 ? 5 : 4;
  if (rest.length <= split) return `(${ddd}) ${rest}`;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

const isComplete = (value) => toE164(value) !== null;

function errorEl(input) {
  let el = input.parentElement.querySelector(":scope > .qd-phone-error");
  if (!el) {
    el = document.createElement("p");
    el.className = "qd-phone-error";
    el.id = (input.id || "qd-phone") + "-erro";
    el.setAttribute("role", "alert");
    el.hidden = true;
    input.after(el);
  }
  return el;
}

function setError(input, message) {
  input.setCustomValidity(message);
  const el = errorEl(input);
  el.textContent = message;
  el.hidden = !message;
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", el.id);
  } else {
    input.removeAttribute("aria-invalid");
  }
}

/** Valida o campo; devolve true se pode enviar (vazio e opcional também pode). */
function validate(input) {
  const value = input.value.trim();
  if (!value) {
    setError(input, ""); // obrigatório vazio fica com a validação nativa (required)
    return true;
  }
  const ok = isComplete(value);
  setError(input, ok ? "" : PHONE_ERROR);
  return ok;
}

function onInput(e) {
  const input = e.target;
  const before = input.value;
  const caret = input.selectionStart ?? before.length;
  const digitsBeforeCaret = before.slice(0, caret).replace(/\D/g, "").length;
  const formatted = formatPhone(before);
  if (formatted !== before) {
    input.value = formatted;
    // devolve o cursor depois do mesmo número de dígitos
    let pos = 0;
    let seen = 0;
    const total = formatted.replace(/\D/g, "").length;
    const target = Math.min(digitsBeforeCaret, total);
    while (pos < formatted.length && seen < target) {
      if (/\d/.test(formatted[pos])) seen++;
      pos++;
    }
    if (document.activeElement === input) input.setSelectionRange(pos, pos);
  }
  if (input.validationMessage === PHONE_ERROR && isComplete(input.value)) setError(input, "");
}

/** Clique num botão de envio: valida e põe o E.164 no campo antes de o RD ler. */
function onSubmitClick(e) {
  const btn = e.target instanceof Element ? e.target.closest('button, input[type="submit"]') : null;
  if (!btn || (btn.type && btn.type !== "submit")) return;
  const form = btn.form || btn.closest("form");
  const inputs = form ? form.querySelectorAll("input[data-qd-phone]") : [];
  if (!inputs.length) return;

  let submitted = false;
  const onSubmit = () => {
    submitted = true;
    // "mask": a Nuvemshop recebe a máscara (o RD já leu o E.164 no clique)
    inputs.forEach((input) => {
      if (input.dataset.qdPhone === "mask" && input.dataset.qdPhoneMasked) input.value = input.dataset.qdPhoneMasked;
    });
  };
  form.addEventListener("submit", onSubmit, { once: true, capture: true });

  inputs.forEach((input) => {
    if (!validate(input)) return;
    const e164 = toE164(input.value);
    if (!e164) return;
    input.dataset.qdPhoneMasked = formatPhone(input.value);
    input.value = e164;
  });

  // Envio bloqueado (outro campo inválido, reCAPTCHA…): o cliente volta a ver a máscara
  setTimeout(() => {
    form.removeEventListener("submit", onSubmit, { capture: true });
    inputs.forEach((input) => {
      const keepE164 = submitted && input.dataset.qdPhone !== "mask"; // envio assíncrono da plataforma lê depois
      if (!keepE164 && input.dataset.qdPhoneMasked) input.value = input.dataset.qdPhoneMasked;
      delete input.dataset.qdPhoneMasked;
    });
  }, 0);
}

export default function initPhoneFields() {
  const run = () => {
    const inputs = document.querySelectorAll("input[data-qd-phone]");
    if (!inputs.length) return;
    inputs.forEach((input) => {
      if (input.dataset.qdPhoneReady) return;
      input.dataset.qdPhoneReady = "1";
      input.type = "tel";
      input.inputMode = "tel";
      input.autocomplete = "tel-national";
      input.maxLength = 20; // "+55 (48) 99999-9999" colado cabe; a máscara reduz
      if (input.value) input.value = formatPhone(input.value) || input.value;
      input.addEventListener("input", onInput);
      input.addEventListener("blur", () => validate(input));
      input.addEventListener("invalid", () => {
        if (input.validationMessage === PHONE_ERROR) errorEl(input).hidden = false;
      });
    });
    if (!window.__qdPhoneClick) {
      window.__qdPhoneClick = true;
      window.addEventListener("click", onSubmitClick, true);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
}
