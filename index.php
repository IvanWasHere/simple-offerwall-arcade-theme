<?php
/**
 * This theme only renders the SimpleOfferwall user dashboard (via simpleofferwall.php).
 * If it is activated as the site's WordPress theme, send visitors to the dashboard instead.
 */
if (!defined('ABSPATH')) {
  exit();
}
if (function_exists('simpleofferwall_dashboard_url')) {
  wp_safe_redirect(simpleofferwall_dashboard_url());
  exit;
}
?><!DOCTYPE html>
<html><head><meta charset="utf-8"><title><?php bloginfo('name'); ?></title></head>
<body><p>This theme requires the SimpleOfferwall plugin. Activate the plugin and choose this theme under SimpleOfferwall → Settings → Themes.</p></body></html>
