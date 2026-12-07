{#
  CPAP Fit: "Avise-me quando chegar" — aparece na página de produto no lugar de preço, COMPRAR e frete
  quando o produto está sem estoque (product.available falso). Incluído por snippets/product/product-form.tpl.

  Envia pelo formulário de contato nativo da Nuvemshop, como a newsletter do rodapé: action "/winnie-pooh"
  trocada por "" no envio (posta na própria página), campo-armadilha "winnie-pooh" contra robôs. A mensagem
  chega no e-mail de contato da loja com o nome e o link do produto. Quando o estoque volta (Bling), o
  produto fica disponível e este bloco some sozinho.
#}
{% set qd_notify_sent = contact and contact.type == 'contact' %}
<div id="avise-me" class="qd-notify" data-store="product-notify-{{ product.id }}">
	<p class="qd-notify-title">Produto indisponível no momento.</p>
	<p class="qd-notify-text">Avise-me quando chegar</p>

	{% if qd_notify_sent and contact.success %}
		<div class="qd-notify-alert qd-notify-alert-success" role="status">Pronto! Vamos te avisar quando o produto chegar.</div>
	{% else %}
		{% if qd_notify_sent %}
			<div class="qd-notify-alert qd-notify-alert-error" role="alert">Preencha nome e e-mail para receber o aviso.</div>
		{% endif %}
		<form class="qd-notify-form" method="post" action="/winnie-pooh" onsubmit="this.setAttribute('action', location.pathname + '#avise-me');" data-store="product-notify-form">
			<div class="winnie-pooh" style="display: none;">
				<label for="winnie-pooh-notify">{{ 'contact.do_not_fill' | t }}</label>
				<input id="winnie-pooh-notify" type="text" name="winnie-pooh" tabindex="-1" autocomplete="off"/>
			</div>
			<input type="hidden" name="type" value="contact"/>
			<input type="hidden" name="product" value="{{ product.id }}"/>
			<input type="hidden" name="message" value="Avise-me quando chegar: {{ product.name }} — {{ product.canonical_url }}"/>

			<div class="qd-notify-field">
				<label class="qd-notify-label" for="qd-notify-name">Nome</label>
				<input class="form-control" id="qd-notify-name" type="text" name="name" autocomplete="name" required/>
			</div>
			<div class="qd-notify-field">
				<label class="qd-notify-label" for="qd-notify-email">E-mail</label>
				<input class="form-control" id="qd-notify-email" type="email" name="email" autocomplete="email" required/>
			</div>
			<div class="qd-notify-field">
				<label class="qd-notify-label" for="qd-notify-phone">WhatsApp</label>
				<input class="form-control" id="qd-notify-phone" type="tel" name="phone" autocomplete="tel-national" inputmode="tel" placeholder="(00) 00000-0000" data-qd-phone="e164"/>
			</div>
			<button class="qd-notify-submit btn btn-primary" type="submit" name="contact" value="Avise-me">Avise-me</button>
		</form>
	{% endif %}
</div>
