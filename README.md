# PostHog on a WordPress landing page: Lumora Spa

How [Huitzi](https://huitzi.tech) added product analytics to [lumoradepilacion.com](https://lumoradepilacion.com), the one-page site of a laser hair removal studio in Metepec, Mexico. Visitors read the offer and book over WhatsApp, so the whole setup answers one question: **which channels, offers and buttons bring people to WhatsApp, and where do the rest give up?**

This repo holds only the analytics code and its write-up. The full site lives in a private repo.

## What's here

| Path | What it does |
|---|---|
| [`docs/POSTHOG.md`](docs/POSTHOG.md) | The engagement notes: goal, success metrics, event plan, dashboard spec, privacy decisions, rollout checklist |
| [`theme/inc/posthog.php`](theme/inc/posthog.php) | Prints the official PostHog snippet in `wp_head`, reading the key from `wp-config.php`. Skips logged-in users |
| [`theme/assets/js/posthog-events.js`](theme/assets/js/posthog-events.js) | Event names, the single source of truth |
| [`theme/assets/js/posthog-tracking.js`](theme/assets/js/posthog-tracking.js) | Maps the `data-event` attributes already in the templates to events, fires view events once, and handles the opt-out link |

## Wiring it into a classic theme

One line in the theme's `functions.php`:

```php
require_once get_template_directory() . '/inc/posthog.php';
```

The key and the proxy host go in `wp-config.php` on the server, never in git:

```php
define( 'LUMORA_POSTHOG_KEY', 'phc_...' );
define( 'LUMORA_POSTHOG_HOST', 'https://e.example.com' ); // PostHog managed reverse proxy
```

Because the repo mirrors `public_html`, project docs are blocked from the web in `.htaccess`:

```apache
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteRule ^(README\.md|CLAUDE\.md|docs(/.*)?)$ - [F,L]
</IfModule>
```

## Design choices in one line each

- **No consent banner, nothing on the device:** `persistence: 'memory'` keeps session replay working without cookies or localStorage.
- **No personal data:** no `identify()`, property values are fixed slugs written in code, every input is masked, and the contact areas are masked in replays.
- **Managed reverse proxy** on a first-party subdomain, so ad blockers drop fewer events.
- **Privacy signals respected:** with `respect_dnt`, browsers that send Do Not Track or Global Privacy Control (Brave does by default) are never tracked. Counts are a floor, not a total.
- **Opt-out link** in the privacy notice calls `posthog.opt_out_capturing()`; that one choice is the only thing stored.

## Verified in production (2026-12-04)

- Each of the 14 tagged buttons and links sends exactly one event with the right properties; `service_viewed` and `price_list_viewed` fire once each on scroll.
- Events arrive in PostHog through the proxy; session replay is active.
- A normal visit stores nothing in cookies, localStorage or sessionStorage.
- The opt-out survives a reload and stops events and replay.

## License

All rights reserved. Shared to show the approach; ask before reusing the code.
