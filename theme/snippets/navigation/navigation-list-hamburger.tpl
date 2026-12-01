{#
  Navigation List Hamburger
  Recursive navigation tree for mobile hamburger menu with submenus.
#}
{% set subitem = subitem | default(false) %}

{# CPAP Fit: troca de itens do menu — mesmas regras e campos do bloco Menu (blocks/header-navigation.tpl) #}
{% set qd_nav = nav_block is defined and nav_block ? nav_block.settings : {} %}
{% set qd_link_acomp = settings.qd_link_acompanhamento | default('/acompanhamento-passos/') %}
{% set qd_link_aluguel = settings.qd_link_aluguel | default(store.whatsapp) %}
{% set qd_swaps = [
	{ on: qd_nav.qd_passos_enabled is not same as(false), match: qd_nav.qd_passos_match | default('/servicos/apoio-e-monitoramento-de-cpap/'), label: qd_nav.qd_passos_label | default('Acompanhamento PASSOS'), url: qd_nav.qd_passos_url | default(qd_link_acomp) },
	{ on: qd_nav.qd_aluguel_enabled is not same as(false) and qd_link_aluguel, match: qd_nav.qd_aluguel_match | default('/servicos/aluguel-de-equipamentos/'), label: qd_nav.qd_aluguel_label, url: qd_link_aluguel }
] %}

{% for item in navigation %}

	{% set nav_panel_id = 'nav-panel-id-' ~ random() %}

	{# Collect mobile banner blocks assigned to this item or to all items #}
	{% set item_banners = [] %}
	{% if not subitem and nav_banner_blocks is defined and nav_banner_blocks | length > 0 %}
		{% for banner_block in nav_banner_blocks %}
			{% set is_banner = banner_block.type == 'navigation-banner' and banner_block.settings.image and banner_block.settings.show_on_mobile %}
			{% set matches_item = banner_block.settings.menu_item == item.name or banner_block.settings.menu_item == '_all' %}
			{% if is_banner and matches_item %}
				{% set item_banners = item_banners | merge([banner_block]) %}
			{% endif %}
		{% endfor %}
	{% endif %}
	{% set has_panel = item.subitems or item_banners | length > 0 %}

	{% if has_panel %}
		<div class="nav-item item-with-subitems" data-component="menu.item">
			<button class="js-modal-open-private nav-list-link {{ item.current ? 'selected' }}" data-target="#{{ nav_panel_id }}" data-modal-url="#{{ nav_panel_id }}">
				{{ item.name }}
				<span class="nav-list-arrow">
					<svg class="icon-inline"><use xlink:href="#chevron"/></svg>
				</span>
			</button>

			{# CPAP Fit: dock_desktop — submenu encostado à esquerda também entre 768px e 1199px (ver header-nav-mobile.tpl) #}
			{% embed 'snippets/modals/modal.tpl' with {
				modal_id: nav_panel_id,
				data_component: 'nav-hamburger',
				dismiss_all_modals_on_close: 'true',
				modal_footer: false,
				back_button: true,
				title: item.name,
				position: {
					appear_from: 'right',
					dock_desktop: 'left',
				},
				layout: {
					overlay: false,
				},
				modal_classes: {
					modal: 'modal-nav-hamburger',
					body: 'nav-hamburger-body',
					close_button: 'js-close-all-nav-modals',
					close_icon: 'icon-inline',
				}
			} %}
				{% block modal_body %}
					{% if item.isCategory %}
						<div class="nav-item">
							<a class="nav-list-link {{ item.current ? 'selected' }}" href="{{ item.url }}"{% include 'snippets/qd-link-attrs.tpl' with { url: item.url } %}>
								{% if item.isRootCategory %}
									{{ 'general.view_all_products' | t }}
								{% else %}
									{{ 'general.view_all_in' | t }} {{ item.name }}
								{% endif %}
							</a>
						</div>
					{% endif %}
					{% if item.subitems %}
						{% include 'snippets/navigation/navigation-list-hamburger.tpl' with { 'navigation' : item.subitems, 'subitem' : true } %}
					{% endif %}
					{% for banner_block in item_banners %}
						<div class="nav-mobile-banner-item">
							{% include 'blocks/navigation-banner.tpl' with { block: banner_block } %}
						</div>
					{% endfor %}
				{% endblock %}
			{% endembed %}

		</div>
	{% else %}
		{% set qd_rule = null %}
		{% for r in qd_swaps %}{% if qd_rule is null and r.on and r.match and item.url and r.match in item.url %}{% set qd_rule = r %}{% endif %}{% endfor %}
		<div class="nav-item" data-component="menu.item">
			{% if qd_rule %}
				<a class="nav-list-link" href="{{ qd_rule.url }}"{% include 'snippets/qd-link-attrs.tpl' with { url: qd_rule.url } %}>{{ qd_rule.label ?: item.name }}</a>
			{% else %}
				<a class="nav-list-link {{ item.current ? 'selected' }}" href="{% if item.url %}{{ item.url | setting_url }}{% else %}#{% endif %}"{% include 'snippets/qd-link-attrs.tpl' with { url: item.url } %}>{{ item.name }}</a>
			{% endif %}
		</div>
	{% endif %}
{% endfor %}
