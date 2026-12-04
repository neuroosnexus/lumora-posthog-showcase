<?php
/**
 * PostHog analytics (PostHog Cloud, US region). See docs/POSTHOG.md.
 *
 * Configured in wp-config.php (gitignored) so the key never lands in git:
 *   define( 'LUMORA_POSTHOG_KEY', 'phc_...' );
 *   define( 'LUMORA_POSTHOG_HOST', 'https://e.lumoradepilacion.com' ); // optional: managed reverse proxy
 * Without LUMORA_POSTHOG_KEY nothing is loaded.
 *
 * @package Lumora_Spa
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

function lumora_posthog_enabled() {
	// Logged-in users (the owner editing the site) are not visitors.
	return defined( 'LUMORA_POSTHOG_KEY' ) && LUMORA_POSTHOG_KEY && ! is_user_logged_in();
}

function lumora_posthog_head() {
	if ( ! lumora_posthog_enabled() ) {
		return;
	}
	$config = array(
		'api_host'          => defined( 'LUMORA_POSTHOG_HOST' ) ? LUMORA_POSTHOG_HOST : 'https://us.i.posthog.com',
		'ui_host'           => 'https://us.posthog.com',
		'defaults'          => '2026-08-30',
		// Nothing stored on the visitor's device (no cookies, no localStorage). Unlike cookieless_mode, replay keeps working.
		'persistence'       => 'memory',
		'respect_dnt'       => true, // best-effort; the real opt-out is the data-ph-opt-out link (see posthog-tracking.js)
		'session_recording' => array(
			'maskAllInputs'    => true,
			// Booking and contact areas are masked in replays, even though today they only show business data.
			'maskTextSelector' => '#ubicacion, .closing, .site-footer__contact, .mobile-cta, .ph-mask',
		),
	);
	?>
<script>
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init(<?php echo wp_json_encode( LUMORA_POSTHOG_KEY ); ?>, <?php echo wp_json_encode( $config ); ?>);
</script>
	<?php
}
add_action( 'wp_head', 'lumora_posthog_head', 999 );

function lumora_posthog_scripts() {
	if ( ! lumora_posthog_enabled() ) {
		return;
	}
	$dir = get_template_directory() . '/assets/js/';
	$uri = get_template_directory_uri() . '/assets/js/';
	wp_enqueue_script( 'lumora-posthog-events', $uri . 'posthog-events.js', array(), (string) filemtime( $dir . 'posthog-events.js' ), array( 'in_footer' => true ) );
	wp_enqueue_script( 'lumora-posthog-tracking', $uri . 'posthog-tracking.js', array( 'lumora-posthog-events' ), (string) filemtime( $dir . 'posthog-tracking.js' ), array( 'in_footer' => true ) );
}
add_action( 'wp_enqueue_scripts', 'lumora_posthog_scripts' );
