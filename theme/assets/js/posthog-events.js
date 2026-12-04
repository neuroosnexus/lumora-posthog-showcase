/**
 * PostHog event names: the single source of truth. See docs/POSTHOG.md.
 * Rule: object_action, lowercase snake_case, past tense.
 * Never put personal data (names, phones, emails, health or skin details) in event properties.
 */
window.LUMORA_EVENTS = Object.freeze({
	// Huitzi base template
	WHATSAPP_CLICKED: 'whatsapp_clicked', // { location, service }
	PHONE_CLICKED: 'phone_clicked', // { location }
	CONTACT_FORM_SUBMITTED: 'contact_form_submitted', // { form_name, service }; no form on the site yet
	CTA_CLICKED: 'cta_clicked', // { cta_name, location }
	MAP_DIRECTIONS_CLICKED: 'map_directions_clicked', // { location }

	// Lumora-specific
	SERVICE_VIEWED: 'service_viewed', // { service }
	PRICE_LIST_VIEWED: 'price_list_viewed', // { service }
	PROMO_CLICKED: 'promo_clicked', // { promo_name }
});
