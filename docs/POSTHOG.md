# PostHog at Lumora – engagement notes

Lumora Spa is a laser hair removal and wellness studio in Metepec, Estado de México. This is the first client pilot for Huitzi, the web agency that built and maintains the site. The analytics template starts here: there was no PostHog setup on huitzi.tech to copy, so `docs/POSTHOG.md` and `assets/js/posthog-events.js` from this repo are the Huitzi template from now on.

## The client and the goal

Lumora sells one thing online: an appointment. Nobody pays on the site. A visitor reads the offer ("4 zonas al precio de 1, desde $449", or the 10-session package for $3,500) and opens WhatsApp to book. The business lives or dies on that tap.

The goal: **turn more visits into WhatsApp conversations, and through them, bookings.**

The question we're answering: **which channels, offers, and buttons bring people to WhatsApp, and where do the rest give up?**

## Success metrics

| Metric | Definition | Baseline | Target |
|---|---|---|---|
| Visit conversion rate | Visits with a WhatsApp, phone, or form contact ÷ visits, weekly | TODO – fill after 2 weeks of data | TODO – set after the baseline |
| WhatsApp clicks per week | Count of `whatsapp_clicked` | TODO – fill after 2 weeks of data | TODO – set after the baseline |

The conversion rate is the number we report to the client. Both baselines stay empty until real data exists. No numbers get invented to make this table look finished.

"Visits", not "visitors": the site stores nothing on the visitor's device (see [Decisions](#decisions-and-trade-offs)), so PostHog sees each page load as a new anonymous person. On a one-page site, that's a visit. The rate stays consistent week over week, which is what matters for a trend.

A click isn't a booking. PostHog sees the tap on "Agendar por WhatsApp", not the conversation. Ask Lumora to tally bookings that came through WhatsApp each week (a notebook works). Clicks ÷ bookings is the number that tells us whether the problem is the site or the chat.

## Event plan

Naming rule: `object_action`, lowercase snake_case, past tense. Names live in one file, `wp-content/themes/lumora-spa-hostinger-wordpress/assets/js/posthog-events.js`. `posthog-tracking.js` maps the `data-event` attributes the templates already had to these events, so the PHP templates didn't change.

| Event | Fires when | Properties | Why it exists |
|---|---|---|---|
| `$pageview` | Automatic | UTMs, referrer, device (automatic) | The denominator, and the channel report |
| `whatsapp_clicked` | Any WhatsApp button | `location`, `service` | **The conversion.** Lumora books over WhatsApp |
| `phone_clicked` | Any `tel:` link | `location` | Second conversion path |
| `contact_form_submitted` | A form is sent successfully | `form_name`, `service` | Template parity. **The site has no form today**, so this never fires. Wire it to the success callback if one is ever added, never to the submit click |
| `cta_clicked` | Main non-conversion buttons | `cta_name`, `location` | Today: the Google reviews link in the hero. Every other main button goes to WhatsApp and counts as `whatsapp_clicked` instead |
| `map_directions_clicked` | "Ver en Maps" or "Cómo llegar" | `location` | Intent to visit in person. Not counted as a conversion |
| `service_viewed` | The offer cards scroll into the upper 70% of the screen, once per visit | `service` | First funnel step past landing |
| `price_list_viewed` | The pricing terms and package button scroll into view, once per visit | `service` | Second funnel step: they read the conditions (deposit, final price depends on zones) |
| `promo_clicked` | "Consultar disponibilidad" or "Quiero el paquete de 10 sesiones" | `promo_name` | Which promo pulls. These buttons also fire `whatsapp_clicked`; `promo_clicked` is never added to conversions |

Property values in use today:

- `location`: `header`, `hero`, `offer`, `benefits`, `location_button`, `location_text`, `closing`, `floating` (the sticky mobile button), `footer`.
- `service`: `cuatro_zonas`, `paquete_10_sesiones`, `valoracion`. These name the **offer the WhatsApp message asks about**, never the body zones a person wants.
- `promo_name`: `cuatro_zonas_precio_de_una`, `paquete_10_sesiones_3500`.

When the promo changes in wp-admin, update the slugs at the top of `posthog-tracking.js`. A new promo with a new name is a new series, which is what we want.

Autocapture is on, so FAQ opens, nav clicks, and rage clicks are recorded as `$autocapture` without custom events. They don't need names until someone asks a question about them.

One honest caveat on the funnel: the price is in the H1, so everyone "sees a price" on landing. `price_list_viewed` measures reading the conditions, and on a one-page site the two view events sit one scroll apart. The funnel earns its keep once the site has separate service pages.

## Implementation

- **Stack:** WordPress 7.1.5, the custom classic theme `lumora-spa-hostinger-wordpress`, Hostinger shared hosting (LiteSpeed plus Hostinger's CDN). Files are uploaded by hand; git is a backup, not a deploy pipeline.
- **Install:** the official PostHog snippet from [the WordPress docs](https://posthog.com/docs/libraries/wordpress), printed in `wp_head` by `inc/posthog.php`. No plugin: one fewer thing to update.
- **Project:** PostHog Cloud, US region, a **separate project** from huitzi.tech. Client data never mixes.
- **Key:** set in `wp-config.php` on the server, which git ignores. Without it, the theme prints nothing:

  ```php
  define( 'LUMORA_POSTHOG_KEY', 'phc_...' );
  define( 'LUMORA_POSTHOG_HOST', 'https://e.lumoradepilacion.com' ); // after the proxy exists
  ```

  The project key is public by design (every visitor's browser sees it), so this is about keeping client config out of the repo, not secrecy.
- **Logged-in users are not tracked**, so Lumora editing her own site doesn't show up as traffic.

## Dashboard: "Lumora – website health"

Create these in PostHog (**Dashboards → New dashboard**, name it `Lumora – website health`). First, create one action: **Data management → Actions → New action**, name `Contacted Lumora`, with three match groups: event `whatsapp_clicked`, event `phone_clicked`, event `contact_form_submitted`.

1. **Weekly visitors by channel.** Trends · series `$pageview`, **Unique users** · interval **Week** · breakdown **HogQL expression**:
   `if(session.$entry_utm_campaign = 'google_business_profile', 'Google Maps / Business Profile', session.$channel_type)`
   Google Business Profile traffic needs the UTM below, or it hides inside "Organic Search" and "Direct".
2. **Weekly conversions.** Trends · series `whatsapp_clicked`, `phone_clicked`, `contact_form_submitted`, all **Total count** · interval **Week** · display **Stacked bar**.
3. **Visit conversion rate.** Trends · A = action `Contacted Lumora`, **Unique users** · B = `$pageview`, **Unique users** · formula `A / B * 100` · interval **Week**. Name it "Conversion rate (%)". This is the client number.
4. **Conversions by service and button.** Two insights: action `Contacted Lumora`, **Total count**, interval **Week**, display **Table**, one with breakdown `service` and one with breakdown `location`.
5. **Funnel.** Funnels · steps `$pageview` → `service_viewed` → `price_list_viewed` → `whatsapp_clicked` · conversion window **1 hour** · step order **Sequential**.

Tag the website link in the Google Business Profile as
`https://lumoradepilacion.com/?utm_source=google&utm_medium=organic&utm_campaign=google_business_profile`.
It takes two minutes and is the only way to tell Maps visitors apart from search visitors.

The Web analytics dashboard comes free and covers top pages, referrers, devices, and cities. This dashboard is for the client conversation.

## Decisions and trade-offs

**Reverse proxy: PostHog's managed reverse proxy.** Shared hosting doesn't give us a reliable way to run a proxy, and a PHP proxy would put every event through the same PHP workers that serve the page. The managed proxy is free on PostHog Cloud and only needs a CNAME at Hostinger DNS. It went live on 2026-12-04 at `e.lumoradepilacion.com`, the same day as launch; before that, events went straight to `us.i.posthog.com` and ad blockers dropped some of them. The proxy runs on Cloudflare, so the privacy notice lists Cloudflare as a processor.

**Consent: no banner, nothing stored on the device.** PostHog runs with `persistence: 'memory'`: no cookies, no localStorage. We considered `cookieless_mode: 'always'`, but it turns off session replay, and replay is half the value here. Memory persistence keeps replay working, and the cost is small on a one-page site:

- Every page load is a new anonymous visitor, so weekly "unique visitors" are really visits, and returning customers aren't recognized.
- Sessions don't survive a reload or a second tab.
- Feature flag variants are assigned per page load (relevant for experiments).

Mexico's LFPDPPP doesn't require an opt-in banner for analytics. It requires a privacy notice that says which tracking technologies you use and how to turn them off. The notice draft covers that, plus a "turn off analytics" link that calls `posthog.opt_out_capturing()`. That one choice is stored in the browser, because remembering "no" is the whole point. `respect_dnt` is also on, and it covers more than the name suggests: posthog-js treats both Do Not Track and Global Privacy Control as an opt-out. Brave sends GPC by default (checked in production on 2026-12-04: a stock Brave browser sends no events at all), and so do DuckDuckGo's browser and Firefox with the setting on. Those visitors never appear in PostHog, so every count here is a floor, not a total. Test with Chrome or Safari, not Brave.

**What we deliberately don't track:**

- **No `identify()`, ever.** No names, phone numbers, or emails in events or properties. The WhatsApp chat happens in WhatsApp, outside PostHog.
- **No body or health data.** `service` names the offer ("cuatro_zonas"), not which zones a person is treating, their skin type, or their conditions. Knowing it wouldn't change a single decision on the site, so we don't collect it.
- **No form input values.** Autocapture never sends them, and replay masks them.
- **No IP addresses at rest.** Turn on "Discard client IP data". City-level location still works, because GeoIP enrichment runs before the IP is dropped.

## Privacy

In plain words:

- **Replays don't show anything typed.** Every input is masked (`maskAllInputs`).
- **The booking and contact areas are masked in replays:** the location and hours section, the closing booking block, the footer contact links, and the sticky mobile button. Today they only show the business's own phone and address, but masking them now means nobody has to remember to do it when a form shows up there. Add `class="ph-mask"` to any future element that could show personal text.
- **Nothing is stored on the visitor's device**, except the "no" of someone who opts out.
- **No personal data in events.** Event properties are fixed slugs written in code, never text from the page or from the visitor.
- **IPs are discarded before storage.** PostHog keeps the city, not the address.

The Spanish privacy notice is in `docs/aviso-de-privacidad-analitica.md`, published on 2026-12-04 at https://lumoradepilacion.com/aviso-de-privacidad/ with the opt-out link and a footer link. It only covers the website analytics. A full notice that also covers WhatsApp and phone booking data and health data is drafted in `docs/aviso-de-privacidad-integral.md` (a WordPress draft too, not published) and needs Lumora's answers and a specialist's review.

## Monthly report

Five numbers, each tied to a decision. Lumora gets access to the same dashboard we use.

| Number | Decision it informs |
|---|---|
| Visit conversion rate | Is the site doing its job? If it drops, look at what changed: offer, copy, or traffic mix |
| WhatsApp clicks per week (with Lumora's booking tally next to it) | Is the gap in the site or in the chat? A high click count with few bookings means faster replies, not a new website |
| Visits by channel | Where to put effort: Google Business Profile posts and reviews, social, or search |
| Conversions by button `location` | Which buttons earn their space. If the floating button carries mobile, the hero button can afford to say something else |
| Conversions by `service` and `promo_name` | Which offer to lead with: the 4-zone promo or the 10-session package |

Session replays aren't a number, but each report should include two or three short clips of real visits that didn't convert, with a sentence on what they show.

## Experiments backlog

The site's traffic is small, so each test needs weeks, and we run one at a time. With memory persistence, a visitor who reloads can land in the other variant. That's acceptable for copy tests, so long as we read the results as directional.

1. **Floating button copy.** Hypothesis: "Pregunta tu precio por WhatsApp" beats "Agendar por WhatsApp" on mobile, because the final price depends on the zones and asking is a smaller step than booking. Metric: `whatsapp_clicked` where `location = floating`, per visit.
2. **Package first.** Hypothesis: showing the 10-session package ($350 per session) as the first offer card raises `paquete_10_sesiones` conversions without lowering total conversions. Metric: conversions by `service`.
3. **Reviews next to the booking button.** Hypothesis: putting "4.6 en Google" beside the closing booking button lifts `whatsapp_clicked` at `location = closing` among visitors who scrolled the whole page.

## Rollout checklist

1. Create the PostHog project (US Cloud, separate from huitzi.tech). In its settings, enable session replay and autocapture, and turn on "Discard client IP data".
2. Add `LUMORA_POSTHOG_KEY` to `wp-config.php` on the server.
3. Upload `functions.php`, `inc/posthog.php`, and `assets/js/posthog-*.js`, then purge the LiteSpeed and Hostinger CDN caches.
4. Verify on a phone (Chrome or Safari: Brave sends GPC and is never tracked) with `?__posthog_debug=true` and the **Activity → Live events** view: every event once, with the right properties. The debug flag saves `ph_debug` in that browser's localStorage; open the page once with `?__posthog_debug=false` to remove it. Then watch one replay and confirm the masked areas.
5. Set up the managed reverse proxy (organization settings → proxy, CNAME `e.lumoradepilacion.com` at Hostinger DNS), then set `LUMORA_POSTHOG_HOST`.
6. Build the dashboard above and add the UTM to the Google Business Profile link.
7. Publish the privacy notice (Lumora's call), with the opt-out link.

Don't upload `docs/` to the server: anything in `public_html` is public.

## What I learned

TODO – after two weeks of real data.
