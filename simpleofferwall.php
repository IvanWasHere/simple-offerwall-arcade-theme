<?php
/**
 * SimpleOfferwall user-dashboard template (theme contract 1, see theme-docs.md in the plugin).
 * Included by the plugin on the user endpoint (default /surveys/…) with $theme = the active theme definition.
 *
 * @var array $theme
 */
if (!defined('ABSPATH')) {
  exit();
}
simpleofferwall_theme_enqueue_app($theme, 'build/app.js', 'build/app.css');
?><!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
  <meta charset="<?php bloginfo('charset'); ?>">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <title><?php echo esc_html(get_bloginfo('name')); ?></title>
  <?php wp_print_styles(); ?>
  <?php wp_print_head_scripts(); ?>
</head>
<body>
  <div id="sow-root"></div>
  <noscript>Please enable JavaScript to use this page.</noscript>
  <?php wp_print_footer_scripts(); ?>
</body>
</html>
