/**
 * Lumora's custom PostHog events. Event names live in posthog-events.js.
 * The templates already tag every conversion link with data-event; this file maps those tags to events.
 */
(function () {
	var E = window.LUMORA_EVENTS;
	if (!E || !window.posthog) return;

	// Slugs follow what each WhatsApp message asks for (live offer, 2026-12-02). When the promo changes, change them here.
	var ZONES = 'cuatro_zonas';
	var PACKAGE = 'paquete_10_sesiones';
	var W = E.WHATSAPP_CLICKED;

	// data-event value -> events to capture. Promo buttons also count as a WhatsApp conversion.
	var CLICKS = {
		whatsapp_header: [[W, { location: 'header', service: ZONES }]],
		whatsapp_hero: [[W, { location: 'hero', service: ZONES }]],
		whatsapp_disponibilidad: [[W, { location: 'offer', service: ZONES }], [E.PROMO_CLICKED, { promo_name: 'cuatro_zonas_precio_de_una' }]],
		whatsapp_paquete: [[W, { location: 'offer', service: PACKAGE }], [E.PROMO_CLICKED, { promo_name: 'paquete_10_sesiones_3500' }]],
		whatsapp_valoracion: [[W, { location: 'benefits', service: 'valoracion' }]],
		whatsapp_location: [[W, { location: 'location_button', service: ZONES }]],
		whatsapp_closing: [[W, { location: 'closing', service: ZONES }]],
		whatsapp_mobile_sticky: [[W, { location: 'floating', service: ZONES }]],
		phone_footer: [[E.PHONE_CLICKED, { location: 'footer' }]],
		phone_text: [[E.PHONE_CLICKED, { location: 'location_text' }]],
		phone_location: [[E.PHONE_CLICKED, { location: 'location_button' }]],
		maps_footer: [[E.MAP_DIRECTIONS_CLICKED, { location: 'footer' }]],
		maps_location: [[E.MAP_DIRECTIONS_CLICKED, { location: 'location_button' }]],
		reviews_hero: [[E.CTA_CLICKED, { cta_name: 'google_reviews', location: 'hero' }]],
	};

	document.addEventListener('click', function (event) {
		if (!event.target.closest) return;
		// Opt-out link for the privacy notice: <a href="#" data-ph-opt-out>Desactivar la analítica</a>.
		var optOut = event.target.closest('[data-ph-opt-out]');
		if (optOut) {
			event.preventDefault();
			window.posthog.opt_out_capturing();
			optOut.textContent = 'Listo: la analítica está desactivada en este navegador.';
			return;
		}
		var el = event.target.closest('[data-event]');
		var hits = el && CLICKS[el.getAttribute('data-event')];
		if (!hits) return;
		hits.forEach(function (hit) {
			// send_instantly: the visitor is leaving for WhatsApp, the dialer, or Maps; don't wait for a batch.
			window.posthog.capture(hit[0], hit[1], { send_instantly: true });
		});
	});

	// View events fire at most once per page load.
	var seen = {};
	function once(name, props) {
		if (seen[name]) return;
		seen[name] = true;
		window.posthog.capture(name, props);
	}

	if (!('IntersectionObserver' in window)) return;
	var observer = new IntersectionObserver(function (entries) {
		entries.forEach(function (entry) {
			if (!entry.isIntersecting) return;
			// Service first, always: the funnel needs service_viewed before price_list_viewed.
			once(E.SERVICE_VIEWED, { service: ZONES });
			if (entry.target.getAttribute('data-ph-view') === 'price') once(E.PRICE_LIST_VIEWED, { service: ZONES });
			observer.unobserve(entry.target);
		});
	}, { rootMargin: '0px 0px -30% 0px' }); // counts once the element reaches the upper 70% of the screen

	// The offer section: the zone cards are the service, the terms and package button below them are the prices.
	document.querySelectorAll('#oferta .card-grid').forEach(function (el) {
		observer.observe(el);
	});
	document.querySelectorAll('#oferta .section__description, #oferta .actions').forEach(function (el) {
		el.setAttribute('data-ph-view', 'price');
		observer.observe(el);
	});
})();
