<?php
/**
 * Migration: the route place lists and the data cleanup of ticket 08, on
 * Arnór's decisions of 16 December 2026. It carries the same content changes
 * to every site, production included, which has the content as it was before
 * the rebuild. Each step looks at the site first and does nothing where it
 * has already been done. Deleted content goes to the trash.
 *
 * Posts are found by slug, because IDs differ between sites. Operators and
 * routes share some slugs, so the post type is always given.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Each route's places in the order it serves them, drafted from the order in
 * which the route's segments in the map document pass the places that listed
 * the route, and set by hand where the segments do not settle it (ticket 08).
 */
const PT_ROUTE_PLACES = [
	'50-reykjavik-akranes-borgarnes'                  => [ 'reykjavik', 'vallargrundkjalarnes', 'akranes', 'melahverfi', 'borgarnes' ],
	'51-reykjavik-selfoss'                            => [ 'reykjavik', 'hveragerdi', 'selfoss' ],
	'63-borgarnes-varmarlandsskoli'                   => [ 'borgarnes', 'baula', 'varmalandsskoli' ],
	'64-borgarnes-kleppjarnsreykir'                   => [ 'borgarnes', 'hvanneyri', 'kleppjarnsreykir' ],
	'65-borgarnes-budardalur'                         => [ 'borgarnes', 'budardalur' ],
	'91-egilsstadir-neskaupstadur'                    => [ 'egilsstadir', 'reydarfjordur', 'eskifjordur', 'neskaupstadur' ],
	'92-faskrudsfjordur-breiddalsvik'                 => [ 'faskrudsfjordur', 'stodvarfjordur', 'breiddalsvik' ],
	'96-neskaupstadur-faskrudsfjordur'                => [ 'neskaupstadur', 'eskifjordur', 'reydarfjordur', 'faskrudsfjordur' ],
	'akureyri-egilsstadir'                            => [ 'akureyri', 'fnjoskarbru', 'nordausturvegur', 'godafoss-fossholl', 'einarsstadaskali', 'laugar', 'skutustadir', 'myvatn', 'jokulsa-a-fjollum', 'vopnafjordur-crossroads', 'skjoldolfsstadir', 'fellabaer', 'egilsstadir' ],
	'akureyri-grimsey'                                => [ 'akureyri', 'grimsey' ],
	'akureyri-husavik'                                => [ 'akureyri', 'fnjoskarbru', 'nordausturvegur', 'godafoss-fossholl', 'einarsstadaskali', 'laugar', 'adaldalsvegur', 'husavik' ],
	'akureyri-siglufjordur'                           => [ 'akureyri', 'hjalteyri-crossroads', 'litli-arsskogssandur-crossroads', 'dalvik', 'olafsfjordur', 'siglufjordur' ],
	'akureyri-thorshofn'                              => [ 'akureyri', 'thorshofn' ],
	'akureyri-vopnafjordur'                           => [ 'akureyri', 'vopnafjordur' ],
	'arskogssandur-hrisey'                            => [ 'arskogssandur', 'hrisey' ],
	'blafjoll'                                        => [ 'reykjavik', 'blafjoll' ],
	'blonduos-skagastrond'                            => [ 'blonduos-2', 'skagastrond' ],
	'bolungarvik-hornstrandir'                        => [ 'bolungarvik', 'hornstrandir-area', 'hornvik' ],
	'bolungarvik-isafjordur'                          => [ 'bolungarvik', 'hnifsdalur', 'isafjordur', 'isafjordur-airport' ],
	'borgarfjordur-egilsstadir'                       => [ '265', 'egilsstadir' ],
	'borgarnes-holmavik'                              => [ 'borgarnes', 'bifrost', 'baula', 'budardalur', 'skriduland', 'kroksfjardarnes', 'holmavik' ],
	'borgarnes-reykholt-borgarnes'                    => [ 'borgarnes', 'baula', 'reykholt-2', 'kleppjarnsreykir', 'hvanneyri' ],
	'borgarnes-stykkisholmur-stykkisholmur-borgarnes' => [ 'borgarnes', 'vegamot', 'vatnaleid', 'stykkisholmur' ],
	'brjanslaekur-patreksfjordur-latrabjarg'          => [ 'brjanslaekur', 'patreksfjordur', 'latrabjarg' ],
	'dalvik-grimsey'                                  => [ 'dalvik', 'grimsey' ],
	'dalvik-hrisey'                                   => [ 'dalvik', 'hrisey' ],
	'djupivogur-hofn'                                 => [ 'breiddalsvik', 'djupivogur-2', 'hofn', 'hofn-airport' ],
	'egilsstadir-fellabaer'                           => [ 'egilsstadir', 'fellabaer' ],
	'grindavik-grindavik-crossroads'                  => [ 'grindavik', 'grindavik-crossroads' ],
	'hb1-reykjavik-thorsmork'                         => [ 'reykjavik', 'selfoss', 'hella', 'hvolsvollur' ],
	'hellissandur-rif-olafsvik'                       => [ 'hellissandur', 'rif', 'olafsvik' ],
	'husavik-flatey-skjalfandi'                       => [ 'husavik', 'flatey-n' ],
	'hveragerdi-thorlakshofn'                         => [ 'hveragerdi', 'thorlakshofn' ],
	'iceland-on-your-own-hiking-pass'                 => [ 'reykjavik', 'selfoss', 'hella', 'rjupnavellir', 'landmannalaugar', 'thorsmork' ],
	'isafjordur-hornstrandir'                         => [ 'isafjordur', 'hornstrandir-area' ],
	'isafjordur-hornstrandir-2'                       => [ 'isafjordur', 'hornstrandir-area' ],
	'isafjordur-sudureyri-thingeyri'                  => [ 'thingeyri', 'flateyri', 'isafjordur', 'sudureyri' ],
	'isafjordur-vigur'                                => [ 'isafjordur', 'vigur' ],
	'kef-airport-blue-lagoon'                         => [ 'keflavik-international-airport', 'blue-lagoon' ],
	'kef-airport-blue-lagoon-2'                       => [ 'keflavik-international-airport', 'blue-lagoon' ],
	'kef-airport-reykjavik'                           => [ 'keflavik-international-airport', 'reykjavik' ],
	'mn-mjoifjordur-neskaupstadur'                    => [ 'mjoifjordur', 'neskaupstadur' ],
	'myvatn-herdubreidarlindir-askja'                 => [ 'myvatn', 'herdubreidarlindir', 'askja-2' ],
	'nordurfjordur-hornvik'                           => [ 'nordurfjordur', 'reykjarfjordur', 'hornstrandir-area', 'hornvik' ],
	'patreksfjordur-bildudalur'                       => [ 'patreksfjordur', 'talknafjordur', 'bildudalur' ],
	'patreksfjordur-bildudalur-airport'               => [ 'patreksfjordur', 'talknafjordur', 'bildudalur', 'bildudalur-airport' ],
	'patreksfjordur-brjanslaekur-isafjordur'          => [ 'patreksfjordur', 'brjanslaekur', 'flokalundur', 'dynjandi', 'thingeyri', 'isafjordur' ],
	'reykjanesbaer-sandgerdi'                         => [ 'reykjanesbaer', 'sandgerdi', 'gardur' ],
	'reykjavik-akureyri'                              => [ 'reykjavik', 'akureyri' ],
	'reykjavik-akureyri-akureyri-reykjavik'           => [ 'reykjavik', 'vallargrundkjalarnes', 'akranes', 'melahverfi', 'borgarnes', 'bifrost', 'baula', 'stadarskali', 'hvammstangavegur-crossroads', 'vidigerdi', 'blonduos-2', 'varmahlid', 'saudarkrokur', 'akureyri' ],
	'reykjavik-bildudalur'                            => [ 'reykjavik', 'bildudalur-airport' ],
	'reykjavik-blue-lagoon'                           => [ 'reykjavik', 'blue-lagoon' ],
	'reykjavik-blue-lagoon-2'                         => [ 'reykjavik', 'blue-lagoon' ],
	'reykjavik-egilsstadir'                           => [ 'reykjavik', 'egilsstadir' ],
	'reykjavik-gjogur'                                => [ 'reykjavik', 'gjogur' ],
	'reykjavik-hofn'                                  => [ 'reykjavik', 'hveragerdi', 'selfoss', 'hella', 'hvolsvollur', 'skogar', 'vik', 'kirkjubaejarklaustur', 'skaftafell', '300', 'jokulsarlon', 'hofn' ],
	'reykjavik-hofn-2'                                => [ 'reykjavik', 'hofn-airport', 'hofn' ],
	'reykjavik-husavik'                               => [ 'reykjavik', 'husavik' ],
	'reykjavik-isafjordur'                            => [ 'reykjavik', 'isafjordur-airport', 'isafjordur' ],
	'reykjavik-kef-airport'                           => [ 'reykjavik', 'grindavik-crossroads', 'reykjanesbaer', 'keflavik-international-airport' ],
	'reykjavik-landeyjahofn'                          => [ 'reykjavik', 'hveragerdi', 'selfoss', 'hella', 'hvolsvollur', 'landeyjahofn' ],
	'reykjavik-landmannalaugar-txl'                   => [ 'reykjavik', 'hella', 'rjupnavellir', 'landmannalaugar' ],
	'reykjavik-skogar'                                => [ 'reykjavik', 'selfoss', 'hella', 'hvolsvollur', 'skogar' ],
	'reykjavik-vestmannaeyjar'                        => [ 'reykjavik', 'vestmannaeyjar' ],
	'reykjavik-videy'                                 => [ 'reykjavik', 'videy' ],
	'saudarkrokur-drangey'                            => [ 'saudarkrokur', 'drangey' ],
	'sca-hvolsvollur-thorsmork-skogar'                => [ 'hvolsvollur', 'bru', 'thorsmork', 'skogar' ],
	'selfoss-fludir-laugarvatn-selfoss'               => [ 'selfoss', 'borg', 'reykholt', 'fludir', 'brautarholt', 'laugarvatn', 'laugaras' ],
	'selfoss-fludir-selfoss'                          => [ 'selfoss', 'borg', 'reykholt', 'fludir', 'brautarholt', 'laugaras' ],
	'selfoss-stokkseyri-eyrarbakki'                   => [ 'selfoss', 'sandvik', 'tjarnabyggd', 'eyrarbakki', 'stokkseyri' ],
	'seydisfjordur-egilsstadir'                       => [ '266', 'egilsstadir' ],
	'seydisfjordur-torshavn-hirtshals'                => [ '266' ],
	'stykkisholmur-flatey-brjanslaekur'               => [ 'stykkisholmur', 'flatey', 'brjanslaekur' ],
	'stykkisholmur-hellissandur'                      => [ 'stykkisholmur', 'vatnaleid', 'grundarfjordur', 'olafsvik', 'rif', 'hellissandur' ],
	'txth-reykjavik-thorsmork'                        => [ 'reykjavik', 'hella', 'hvolsvollur', 'thorsmork' ],
	'vestmannaeyjar-landeyjahofn'                     => [ 'vestmannaeyjar', 'landeyjahofn' ],
	'vogar-vogar-crossroads'                          => [ 'vogar', 'vogar-crossroads' ],
];

/** Places that are no longer stops (routes 72 and 73). */
const PT_CLEANUP_PLACES = [ 'thoroddsstadir', 'thrastalundur', 'skeida-og-thjorsardalsvegur' ];

/** Routes that no longer run: 61, 83, the Drangsnes–Grímsey V ferry and the Blue Lagoon "(AD)" copy. */
const PT_CLEANUP_ROUTES = [ 'isafjordur-holmavik', 'hvammstangi-hvammstangavegur', 'drangsnes-grimsey', 'bl-kef-airport-blue-lagoon-ad' ];

/** Route-named entries filed as operators, with no routes. */
const PT_CLEANUP_OPERATORS = [
	'grimsey-dalvik',
	'hriseydalvik',
	'isafjordur-holmavik',
	'patreksfjordur-isafjordur',
	'patreksfjordur-bildudalur',
	'patreksfjordur-bildudalur-airport',
];

/**
 * Duplicate routes merged into one: the route that is removed, and the one
 * that is kept. The kept route serves both directions.
 */
const PT_CLEANUP_MERGES = [
	'hvolsvollur-thorsmork-skogar' => 'sca-hvolsvollur-thorsmork-skogar',
	'txl-landmannalaugar-reykjavik' => 'reykjavik-landmannalaugar-txl',
	'reykjavik-kef-airport-flybus'  => 'kef-airport-reykjavik',
	'reykjavik-thorsmork-txth'      => 'txth-reykjavik-thorsmork',
];

/** Strætó's numbers as the June 2026 drawing has them: slug => [ old, new ]. */
const PT_CLEANUP_RENUMBER = [
	'reykjavik-hofn'         => [ '51', '52' ],
	'reykjavik-landeyjahofn' => [ '52', '53' ],
];

/** New routes: the drawing's Strætó 50 and 51, and Látrabjarg, which was filed as an operator. */
const PT_CLEANUP_NEW_ROUTES = [
	'50-reykjavik-akranes-borgarnes'         => [ 'title' => '50 Reykjavík - Akranes - Borgarnes', 'number' => '50', 'start' => 'Reykjavík', 'end' => 'Borgarnes', 'operator' => 'straeto' ],
	'51-reykjavik-selfoss'                   => [ 'title' => '51 Reykjavík - Selfoss', 'number' => '51', 'start' => 'Reykjavík', 'end' => 'Selfoss', 'operator' => 'straeto' ],
	'brjanslaekur-patreksfjordur-latrabjarg' => [ 'title' => 'Brjánslækur - Patreksfjörður - Látrabjarg', 'number' => '', 'start' => 'Brjánslækur', 'end' => 'Látrabjarg', 'operator' => 'westfords-adventures' ],
];

/** Operators' service types (ticket 10): operator slug => term slug. */
const PT_CLEANUP_SERVICE_TYPES = [
	'highland-bus'         => 'scheduled-tourist-buses',
	'trex'                 => 'scheduled-tourist-buses',
	'southcoast-adventure' => 'scheduled-tourist-buses',
	'myvatn-tours'         => 'scheduled-tourist-buses',
	'teitur'               => 'schedpublic',
];

/** The route fields the migration writes, with their ACF keys. */
const PT_ROUTE_FIELD_KEYS = [
	'places'                   => 'field_pt_route_places',
	'number'                   => 'field_5cc2f0f5921b0',
	'destinations'             => 'field_5cf6451fca14e',
	'destinations_start_point' => 'field_5cf64565ca150',
	'destinations_end_point'   => 'field_5cf64576ca151',
	'provider'                 => 'field_5cc2f1ee921b3',
	'one_way_route'            => 'field_5cf64eab3119c',
	'ferry'                    => 'field_5cf652ccdd271',
	'priority'                 => 'field_5d02450d1f387',
];

add_action( 'init', 'pt_migrate_cleanup', 22 );
function pt_migrate_cleanup(): void {
	if ( get_option( 'pt_migration_cleanup' ) ) {
		return;
	}

	pt_cleanup_service_types();

	foreach ( PT_CLEANUP_PLACES as $slug ) {
		pt_cleanup_trash( 'markers', $slug );
	}
	foreach ( PT_CLEANUP_ROUTES as $slug ) {
		pt_cleanup_trash( 'routes', $slug );
	}

	foreach ( PT_CLEANUP_MERGES as $removed => $kept ) {
		pt_cleanup_merge( $removed, $kept );
	}

	foreach ( PT_CLEANUP_RENUMBER as $slug => [ $old, $new ] ) {
		$route = pt_cleanup_post( 'routes', $slug );
		if ( $route && $old === get_post_meta( $route->ID, 'number', true ) ) {
			pt_cleanup_meta( $route->ID, 'number', $new );
			if ( str_starts_with( $route->post_title, $old . ' ' ) ) {
				wp_update_post( [ 'ID' => $route->ID, 'post_title' => $new . substr( $route->post_title, strlen( $old ) ) ] );
			}
		}
	}

	// Látrabjarg's operator entry becomes its route, so it goes first.
	pt_cleanup_trash( 'providers', 'brjanslaekur-patreksfjordur-latrabjarg' );
	foreach ( PT_CLEANUP_NEW_ROUTES as $slug => $route ) {
		pt_cleanup_new_route( $slug, $route );
	}

	$operators_with_routes = [];
	foreach ( pt_cleanup_routes() as $route ) {
		$operators_with_routes[ pt_dataset_post_id( get_post_meta( $route->ID, 'provider', true ) ) ] = true;
	}
	foreach ( PT_CLEANUP_OPERATORS as $slug ) {
		$operator = pt_cleanup_post( 'providers', $slug );
		if ( $operator && ! isset( $operators_with_routes[ $operator->ID ] ) ) {
			wp_trash_post( $operator->ID );
		}
	}

	foreach ( pt_cleanup_routes() as $route ) {
		// A route never saved with a priority or mode flags gets the fields'
		// defaults: priority 4, and no flags, which is a bus.
		if ( ! metadata_exists( 'post', $route->ID, 'priority' ) ) {
			pt_cleanup_meta( $route->ID, 'priority', '4' );
		}
		if ( ! metadata_exists( 'post', $route->ID, 'ferry' ) ) {
			pt_cleanup_meta( $route->ID, 'ferry', '' );
		}
		if ( ! metadata_exists( 'post', $route->ID, 'places' ) ) {
			pt_cleanup_meta( $route->ID, 'places', pt_cleanup_route_places( $route ) );
		}
	}

	update_option( 'pt_migration_cleanup', 1, false );
	pt_dataset_flush();
}

/**
 * A post of a type by slug, in any status but the trash.
 */
function pt_cleanup_post( string $post_type, string $slug ): ?WP_Post {
	$posts = get_posts( [
		'post_type'        => $post_type,
		'name'             => $slug,
		'post_status'      => 'any',
		'numberposts'      => 1,
		'suppress_filters' => true,
	] );
	return $posts[0] ?? null;
}

/**
 * The routes in any status but the trash.
 *
 * @return WP_Post[]
 */
function pt_cleanup_routes(): array {
	return get_posts( [
		'post_type'        => 'routes',
		'post_status'      => 'any',
		'numberposts'      => -1,
		'suppress_filters' => true,
	] );
}

function pt_cleanup_trash( string $post_type, string $slug ): void {
	$post = pt_cleanup_post( $post_type, $slug );
	if ( $post ) {
		wp_trash_post( $post->ID );
	}
}

/**
 * Stores a route field as ACF stores it: the value and its field key.
 */
function pt_cleanup_meta( int $post_id, string $name, $value ): void {
	update_post_meta( $post_id, $name, $value );
	update_post_meta( $post_id, '_' . $name, PT_ROUTE_FIELD_KEYS[ $name ] );
}

/**
 * The service type changes of ticket 10: the "Scheduled Tourist Buses" type,
 * the operators filed under it and under "Scheduled Public Buses", and
 * TourDesk, which is not an operator.
 */
function pt_cleanup_service_types(): void {
	$slug = 'scheduled-tourist-buses';
	if ( ! get_term_by( 'slug', $slug, 'category' ) ) {
		wp_insert_term( 'Scheduled Tourist Buses', 'category', [ 'slug' => $slug ] );
	}
	$term = get_term_by( 'slug', $slug, 'category' );
	if ( $term ) {
		foreach ( PT_SERVICE_TYPE_SEEDS[ $slug ] as $name => $value ) {
			if ( ! metadata_exists( 'term', $term->term_id, $name ) ) {
				update_term_meta( $term->term_id, $name, $value );
				update_term_meta( $term->term_id, '_' . $name, PT_SERVICE_TYPE_FIELD_KEYS[ $name ] );
			}
		}
	}

	foreach ( PT_CLEANUP_SERVICE_TYPES as $operator_slug => $term_slug ) {
		$operator = pt_cleanup_post( 'providers', $operator_slug );
		$term     = get_term_by( 'slug', $term_slug, 'category' );
		if ( $operator && $term && wp_get_post_categories( $operator->ID ) !== [ $term->term_id ] ) {
			wp_set_object_terms( $operator->ID, [ $term->term_id ], 'category' );
		}
	}

	pt_cleanup_trash( 'providers', 'tourdesk' );
}

/**
 * Merges one direction of a route into the other. Arnór split the directions
 * so that each could be booked; where their booking links differ, the merge
 * is not made and both stay.
 */
function pt_cleanup_merge( string $removed_slug, string $kept_slug ): void {
	$removed = pt_cleanup_post( 'routes', $removed_slug );
	$kept    = pt_cleanup_post( 'routes', $kept_slug );
	if ( ! $removed || ! $kept ) {
		return;
	}
	if ( get_post_meta( $removed->ID, 'sales_url', true ) !== get_post_meta( $kept->ID, 'sales_url', true ) ) {
		return;
	}
	pt_cleanup_meta( $kept->ID, 'one_way_route', '' );
	wp_trash_post( $removed->ID );
}

function pt_cleanup_new_route( string $slug, array $route ): void {
	if ( pt_cleanup_post( 'routes', $slug ) ) {
		return;
	}
	$operator = pt_cleanup_post( 'providers', $route['operator'] );
	$id       = wp_insert_post( [
		'post_type'   => 'routes',
		'post_status' => 'publish',
		'post_name'   => $slug,
		'post_title'  => $route['title'],
	] );
	if ( ! $id || is_wp_error( $id ) ) {
		return;
	}
	pt_cleanup_meta( $id, 'number', $route['number'] );
	pt_cleanup_meta( $id, 'destinations', '' );
	pt_cleanup_meta( $id, 'destinations_start_point', $route['start'] );
	pt_cleanup_meta( $id, 'destinations_end_point', $route['end'] );
	pt_cleanup_meta( $id, 'provider', $operator ? (string) $operator->ID : '' );
	pt_cleanup_meta( $id, 'one_way_route', '' );
}

/**
 * A route's first place list: the drafted order for the route, then any other
 * place on this site that lists the route, in slug order. Only published
 * places are kept.
 *
 * @return string[] Place IDs, as ACF stores a relationship.
 */
function pt_cleanup_route_places( WP_Post $route ): array {
	$places = get_posts( [
		'post_type'        => 'markers',
		'post_status'      => 'publish',
		'numberposts'      => -1,
		'orderby'          => 'name',
		'order'            => 'ASC',
		'suppress_filters' => true,
	] );
	$ids = wp_list_pluck( $places, 'ID', 'post_name' );

	$list = [];
	foreach ( PT_ROUTE_PLACES[ $route->post_name ] ?? [] as $slug ) {
		if ( isset( $ids[ $slug ] ) ) {
			$list[] = (string) $ids[ $slug ];
		}
	}
	foreach ( $places as $place ) {
		$routes = array_map( 'intval', (array) ( get_post_meta( $place->ID, 'routes', true ) ?: [] ) );
		if ( in_array( $route->ID, $routes, true ) && ! in_array( (string) $place->ID, $list, true ) ) {
			$list[] = (string) $place->ID;
		}
	}
	return $list;
}
