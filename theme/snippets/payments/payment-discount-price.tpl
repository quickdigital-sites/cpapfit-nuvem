{% set is_visible = visibility_condition is not defined or visibility_condition %}

{% if is_visible %}
	{% set is_product = location == 'product' %}
	{% set is_cart = location == 'cart' %}

	{% set max_discount = is_product ? product.maxPaymentDiscount : cart.maxPaymentDiscount %}
	{% set price_value = max_discount.price %}
	{% set combines_with_free_shipping = max_discount.combinesWithFreeShipping ? 'true' : 'false' %}

	{# CPAP Fit: com o Mercado Pago a plataforma manda o desconto no Pix zerado aqui (maxPaymentDiscount),
	   embora o informe na tabela de parcelas. Quando vier zero, usa o maior desconto por forma de pagamento
	   da tabela de parcelas (installmentsv2, só existe na página de produto) ou, nas vitrines, o percentual
	   do campo "Desconto no Pix mostrado nos cards" (settings.qd_pix_discount). #}
	{% set qd_pix_pct = 0 %}
	{% set qd_pix_name = '' %}
	{% if is_product and not (price_value > 0) %}
		{% if installmentsv2 is defined and installmentsv2.methods is defined %}
			{% for provider in installmentsv2.methods %}
				{% for pm in provider.supported_payment_methods ?? [] %}
					{% if pm.discount > qd_pix_pct %}
						{% set qd_pix_pct = pm.discount %}
						{% set qd_pix_name = pm.name %}
					{% endif %}
				{% endfor %}
			{% endfor %}
		{% else %}
			{% set qd_pix_pct = settings.qd_pix_discount | default(0) %}
			{% set qd_pix_name = 'Pix' %}
		{% endif %}
		{% if qd_pix_pct > 0 %}
			{% set price_value = (product.price * (100 - qd_pix_pct) / 100) | round %}
		{% endif %}
	{% endif %}

	{# CPAP Fit (BUG-004.2): no carrinho, o cart.maxPaymentDiscount que a plataforma calcula com o Mercado Pago
	   considera só o 1º produto (ex.: 79,90 + 188,09 virava 71,91). Com o percentual do campo "Desconto no Pix"
	   o preço no Pix é refeito sobre o total dos produtos (cart.total = produtos − descontos, sem frete).
	   O frete é somado pela plataforma e pelo JS (frontend/src/js/components/pix-price.js, initCartPixPrice). #}
	{% if is_cart and (settings.qd_pix_discount | default(0)) > 0 %}
		{% set qd_pix_pct = settings.qd_pix_discount %}
		{% set qd_pix_name = 'Pix' %}
		{% set price_value = (cart.total * (100 - qd_pix_pct) / 100) | round %}
		{% set combines_with_free_shipping = 'true' %}
	{% endif %}

	{# data-qd-off: % do selo "10% OFF" da página de produto (pdp.css) — o do Pix calculado aqui ou o que a plataforma
	   já manda (com Pix e Boleto no Mercado Pago, maxPaymentDiscount deixou de vir zerado e o data-qd-pix-percent sumiu) #}
	{% set hide_on_product = is_product and (not product.display_price or (not product.showMaxPaymentDiscount and not (qd_pix_pct > 0))) %}
	{% set hide_on_cart = is_cart and (price_value <= 0 or price_value >= cart.total) %}

	{% set container_default_classes = is_product ? 'js-payment-discount-price-product-container payment-discount-price-product-container ' : 'js-payment-discount-price-cart-container payment-discount-price-cart-container ' %}
	{% set container_classes = container_default_classes ~ container_classes %}
	{% set price_classes = is_product ? 'js-payment-discount-price-product payment-discount-price-product' : 'js-payment-discount-price-cart payment-discount-price-cart' %}

	<div class="{{ container_classes }}" {% if hide_on_product or hide_on_cart %}style="display: none;"{% endif %}{% if qd_pix_pct > 0 %} data-qd-pix-percent="{{ qd_pix_pct }}"{% endif %}{% if is_product and (qd_pix_pct > 0 or max_discount.value > 0) %} data-qd-off="{{ qd_pix_pct > 0 ? qd_pix_pct : max_discount.value }}"{% endif %}>
		{% if is_cart %}
			<span>{{ 'payment_discount.or' | t }}</span>
		{% endif %}
		<span
			class="{{ price_classes }} {{ text_classes.price }}"
			data-priceraw-without-shipping="{{ price_value }}"
			data-combines-with-free-shipping="{{ combines_with_free_shipping }}"
		>
			{{ price_value | money }}
		</span>
		{# CPAP Fit (BUG-005): "com Pix", "com Boleto" ou "com Pix ou Boleto", conforme o desconto de cada forma de
		   pagamento; .qd-pay-with mantém o "com" e o nome juntos na mesma linha (main.css) #}
		<span class="qd-pay-with">
			<span>{{ 'payment_discount.with' | t }}</span>
			<span class="{% if is_cart %}js-payment-discount-name-cart{% else %}js-payment-discount-name-product{% endif %} {{ text_classes.payment_method }}">
				{%- include 'snippets/payments/qd-payment-discount-label.tpl' with {
					location: location,
					qd_shown_pct: qd_pix_pct > 0 ? qd_pix_pct : max_discount.value,
					qd_fallback_name: qd_pix_pct > 0 ? qd_pix_name : max_discount.paymentProviderName,
				} -%}
			</span>
		</span>
		{% set max_installments = max_discount.maxInstallments %}
		<span
			class="js-payment-discount-installments"
			data-text-singular="{{ 'product.in_installments_singular' | t('{1}') }}"
			data-text-plural="{{ 'product.in_installments_plural' | t('{1}') }}"
			{% if not max_installments %}style="display: none;"{% endif %}
		>{{ (max_installments == 1 ? 'product.in_installments_singular' : 'product.in_installments_plural') | t(max_installments) }}</span>
	</div>
{% endif %}
