{#
  CPAP Fit (BUG-005): nome da forma de pagamento ao lado do preço com desconto — "com Pix", "com Boleto" ou
  "com Pix ou Boleto". Com o Mercado Pago, a plataforma (maxPaymentDiscount) escolhe um só nome quando Pix e
  Boleto empatam; aqui o nome sai dos descontos de cada forma de pagamento do produto
  (product.payment_methods_config[gateway].payment_method_discounts.pix/boleto.discount).

  Parâmetros:
  - location: 'product' (página de produto, cards, quick shop) ou 'cart' (carrinho lateral e /comprar)
  - qd_shown_pct: % do preço com desconto que está sendo mostrado
  - qd_fallback_name: nome usado quando nem Pix nem Boleto dão esse % (ex.: desconto em outra forma)

  No carrinho vale o desconto que se aplica a todos os produtos (o menor entre eles); brindes ficam de fora.
  O JS refaz o nome do carrinho quando ele muda sem recarregar (frontend/src/js/components/pix-price.js,
  initCartPixPrice, com os data-qd-pay-* de snippets/cart/_cart-item.tpl).
#}
{% set qd_label_pix = -1 %}
{% set qd_label_boleto = -1 %}
{% set qd_label_entries = location == 'cart' ? cart.items : [product] %}
{% for entry in qd_label_entries %}
	{% set qd_label_product = location == 'cart' ? entry.product : entry %}
	{% if not (location == 'cart' and entry.is_gift) %}
		{% set qd_item_pix = 0 %}
		{% set qd_item_boleto = 0 %}
		{% for gateway in qd_label_product.payment_methods_config ?? [] %}
			{% set qd_gateway_pix = gateway.payment_method_discounts.pix.discount ?? 0 %}
			{% set qd_gateway_boleto = gateway.payment_method_discounts.boleto.discount ?? 0 %}
			{% if qd_gateway_pix > qd_item_pix %}{% set qd_item_pix = qd_gateway_pix %}{% endif %}
			{% if qd_gateway_boleto > qd_item_boleto %}{% set qd_item_boleto = qd_gateway_boleto %}{% endif %}
		{% endfor %}
		{% if qd_label_pix < 0 or qd_item_pix < qd_label_pix %}{% set qd_label_pix = qd_item_pix %}{% endif %}
		{% if qd_label_boleto < 0 or qd_item_boleto < qd_label_boleto %}{% set qd_label_boleto = qd_item_boleto %}{% endif %}
	{% endif %}
{% endfor %}
{% set qd_label_has_pix = qd_shown_pct > 0 and qd_label_pix == qd_shown_pct %}
{% set qd_label_has_boleto = qd_shown_pct > 0 and qd_label_boleto == qd_shown_pct %}
{%- if qd_label_has_pix and qd_label_has_boleto -%}
	Pix ou Boleto
{%- elseif qd_label_has_pix -%}
	Pix
{%- elseif qd_label_has_boleto -%}
	Boleto
{%- else -%}
	{{ qd_fallback_name }}
{%- endif -%}
