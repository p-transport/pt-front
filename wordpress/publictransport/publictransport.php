<?php
/**
 * Plugin Name: PublicTransport
 * Description: Post types, fields, ads, the pt/v2 dataset endpoint and the TourDesk tours endpoint for PublicTransport.is.
 * Version: 1.0.0
 * Requires PHP: 8.1
 *
 * Needs Advanced Custom Fields Pro and the ACF Color Palette field (operator colour).
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

require_once __DIR__ . '/includes/migrations.php';
require_once __DIR__ . '/includes/post-types.php';
require_once __DIR__ . '/includes/fields.php';
require_once __DIR__ . '/includes/service-types.php';
require_once __DIR__ . '/includes/dataset.php';
require_once __DIR__ . '/includes/cleanup.php';
require_once __DIR__ . '/includes/route-review.php';
require_once __DIR__ . '/includes/ads.php';
require_once __DIR__ . '/includes/tours.php';
require_once __DIR__ . '/includes/tourdesk-data.php';
