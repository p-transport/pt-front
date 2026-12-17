<?php
/**
 * Migration: the fixes from Arnór's route review of 17 December 2026 (tickets
 * 06 and 08). Akureyri Airport and Egilsstaðir Airport become places of their
 * own, the flights list the airport and not the town, and a few place lists
 * follow the June 2026 drawing. Each step looks at the site first: a place
 * list is changed only where it is still the list this migration expects, so
 * a list edited by hand since is left alone.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/** New places: slug => title, region slug, and the place whose tours link it shares. */
const PT_REVIEW_NEW_PLACES = [
	'akureyri-airport'    => [ 'title' => 'Akureyri Airport', 'region' => 'north-iceland', 'tours_from' => 'akureyri' ],
	'egilsstadir-airport' => [ 'title' => 'Egilsstaðir Airport', 'region' => 'east-iceland', 'tours_from' => 'egilsstadir' ],
];

/** Route place lists: route slug => [ the list expected now, the new list ]. */
const PT_REVIEW_ROUTE_PLACES = [
	// Flights mark the airport, not the town.
	'akureyri-grimsey'                      => [ [ 'akureyri', 'grimsey' ], [ 'akureyri-airport', 'grimsey' ] ],
	'akureyri-vopnafjordur'                 => [ [ 'akureyri', 'vopnafjordur' ], [ 'akureyri-airport', 'vopnafjordur' ] ],
	'akureyri-thorshofn'                    => [ [ 'akureyri', 'thorshofn' ], [ 'akureyri-airport', 'thorshofn' ] ],
	'reykjavik-akureyri'                    => [ [ 'reykjavik', 'akureyri' ], [ 'reykjavik', 'akureyri-airport' ] ],
	'reykjavik-egilsstadir'                 => [ [ 'reykjavik', 'egilsstadir' ], [ 'reykjavik', 'egilsstadir-airport' ] ],
	'reykjavik-isafjordur'                  => [ [ 'reykjavik', 'isafjordur-airport', 'isafjordur' ], [ 'reykjavik', 'isafjordur-airport' ] ],
	'reykjavik-hofn-2'                      => [ [ 'reykjavik', 'hofn-airport', 'hofn' ], [ 'reykjavik', 'hofn-airport' ] ],
	// The buses to Egilsstaðir Airport come from Seyðisfjörður (93) and Fellabær.
	'seydisfjordur-egilsstadir'             => [ [ '266', 'egilsstadir' ], [ '266', 'egilsstadir', 'egilsstadir-airport' ] ],
	'egilsstadir-fellabaer'                 => [ [ 'egilsstadir', 'fellabaer' ], [ 'egilsstadir', 'egilsstadir-airport', 'fellabaer' ] ],
	// 91 is drawn from the airport, badge there, through Egilsstaðir (Arnór, 17 Dec 2026).
	'91-egilsstadir-neskaupstadur'          => [
		[ 'egilsstadir', 'reydarfjordur', 'eskifjordur', 'neskaupstadur' ],
		[ 'egilsstadir-airport', 'egilsstadir', 'reydarfjordur', 'eskifjordur', 'neskaupstadur' ],
	],
	// 57 runs past Akranes, which route 50 serves; 79 leaves 56's line before Laugar.
	'reykjavik-akureyri-akureyri-reykjavik' => [
		[ 'reykjavik', 'vallargrundkjalarnes', 'akranes', 'melahverfi', 'borgarnes', 'bifrost', 'baula', 'stadarskali', 'hvammstangavegur-crossroads', 'vidigerdi', 'blonduos-2', 'varmahlid', 'saudarkrokur', 'akureyri' ],
		[ 'reykjavik', 'vallargrundkjalarnes', 'melahverfi', 'borgarnes', 'bifrost', 'baula', 'stadarskali', 'hvammstangavegur-crossroads', 'vidigerdi', 'blonduos-2', 'varmahlid', 'saudarkrokur', 'akureyri' ],
	],
	'akureyri-husavik'                      => [
		[ 'akureyri', 'fnjoskarbru', 'nordausturvegur', 'godafoss-fossholl', 'einarsstadaskali', 'laugar', 'adaldalsvegur', 'husavik' ],
		[ 'akureyri', 'fnjoskarbru', 'nordausturvegur', 'godafoss-fossholl', 'einarsstadaskali', 'adaldalsvegur', 'husavik' ],
	],
];

/** Place titles spelled as the drawing spells them: slug => [ old, new ]. */
const PT_REVIEW_PLACE_TITLES = [
	'litli-arsskogssandur-crossroads' => [ 'Litli Ársskógssandur Crossroads', 'Litli Árskógssandur Crossroads' ],
];

/** Route numbers as the drawing's badges have them: slug => [ old, new ] (Arnór, 17 Dec 2026). */
const PT_REVIEW_RENUMBER = [
	'blafjoll' => [ 'TRB', 'SKI' ],
];

/** The place fields the migration writes, with their ACF keys. */
const PT_PLACE_FIELD_KEYS = [
	'region'    => 'field_5ce48430ad264',
	'sales_url' => 'field_5cc3040555a60',
];

// After the cleanup migration (22), which fills the place lists first.
add_action( 'init', 'pt_migrate_route_review', 23 );
function pt_migrate_route_review(): void {
	if ( ! pt_migration_claim( 'pt_migration_route_review' ) ) {
		return;
	}

	foreach ( PT_REVIEW_NEW_PLACES as $slug => $place ) {
		pt_review_new_place( $slug, $place );
	}

	foreach ( PT_REVIEW_PLACE_TITLES as $slug => [ $old, $new ] ) {
		$place = pt_cleanup_post( 'markers', $slug );
		if ( $place && $old === $place->post_title ) {
			wp_update_post( [ 'ID' => $place->ID, 'post_title' => $new ] );
		}
	}

	// As in the cleanup migration: the number, and the title where it starts with it.
	foreach ( PT_REVIEW_RENUMBER as $slug => [ $old, $new ] ) {
		$route = pt_cleanup_post( 'routes', $slug );
		if ( $route && $old === get_post_meta( $route->ID, 'number', true ) ) {
			pt_cleanup_meta( $route->ID, 'number', $new );
			if ( str_starts_with( $route->post_title, $old . ' ' ) ) {
				wp_update_post( [ 'ID' => $route->ID, 'post_title' => $new . substr( $route->post_title, strlen( $old ) ) ] );
			}
		}
	}

	$ids = wp_list_pluck(
		get_posts( [
			'post_type'        => 'markers',
			'post_status'      => 'publish',
			'numberposts'      => -1,
			'suppress_filters' => true,
		] ),
		'ID',
		'post_name'
	);
	$to_ids = static function ( array $slugs ) use ( $ids ): ?array {
		$list = [];
		foreach ( $slugs as $slug ) {
			if ( ! isset( $ids[ $slug ] ) ) {
				return null;
			}
			$list[] = (string) $ids[ $slug ];
		}
		return $list;
	};
	foreach ( PT_REVIEW_ROUTE_PLACES as $slug => [ $expected, $new ] ) {
		$route = pt_cleanup_post( 'routes', $slug );
		if ( ! $route ) {
			continue;
		}
		$current  = array_map( 'strval', (array) ( get_post_meta( $route->ID, 'places', true ) ?: [] ) );
		$expected = $to_ids( $expected );
		$new      = $to_ids( $new );
		if ( null !== $expected && null !== $new && $current === $expected ) {
			pt_cleanup_meta( $route->ID, 'places', $new );
		}
	}

	pt_dataset_flush();
}

function pt_review_new_place( string $slug, array $place ): void {
	if ( pt_cleanup_post( 'markers', $slug ) ) {
		return;
	}
	$region = pt_cleanup_post( 'regions', $place['region'] );
	$town   = pt_cleanup_post( 'markers', $place['tours_from'] );
	$id     = wp_insert_post( [
		'post_type'   => 'markers',
		'post_status' => 'publish',
		'post_name'   => $slug,
		'post_title'  => $place['title'],
	] );
	if ( ! $id || is_wp_error( $id ) ) {
		return;
	}
	pt_store_acf_meta( 'post', $id, 'region', $region ? (string) $region->ID : '', PT_PLACE_FIELD_KEYS['region'] );
	pt_store_acf_meta( 'post', $id, 'sales_url', $town ? (string) get_post_meta( $town->ID, 'sales_url', true ) : '', PT_PLACE_FIELD_KEYS['sales_url'] );
}
