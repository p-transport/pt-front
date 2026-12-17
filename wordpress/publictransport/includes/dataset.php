<?php
/**
 * GET /wp-json/pt/v2/dataset: everything the public site needs, in one
 * response, under the glossary's names. The response is kept in a transient
 * and dropped whenever the content behind it is saved. Its version is a hash
 * of the content, so it changes exactly when the content does.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const PT_DATASET_TRANSIENT = 'pt_dataset';

add_action( 'rest_api_init', 'pt_dataset_register_route' );
function pt_dataset_register_route(): void {
	register_rest_route( 'pt/v2', 'dataset', [
		'methods'             => 'GET',
		'callback'            => 'pt_dataset_response',
		'permission_callback' => '__return_true',
	] );
}

function pt_dataset_response(): WP_REST_Response {
	// The cached copy is tied to the plugin's code, so a plugin update that
	// changes the response is not answered from a copy built by the old code.
	$code   = pt_dataset_code_stamp();
	$cached = get_transient( PT_DATASET_TRANSIENT );
	if ( is_array( $cached ) && ( $cached['code'] ?? null ) === $code && is_array( $cached['dataset'] ?? null ) ) {
		$dataset = $cached['dataset'];
	} else {
		$dataset = pt_dataset_build();
		set_transient( PT_DATASET_TRANSIENT, [ 'code' => $code, 'dataset' => $dataset ] );
	}

	$response = new WP_REST_Response( $dataset );
	$response->header( 'Cache-Control', 'public, max-age=60' );
	$response->header( 'ETag', '"' . $dataset['version'] . '"' );
	return $response;
}

/**
 * A stamp of the plugin's PHP files: their names and modification times, so
 * it changes when any of them is changed, added or removed.
 */
function pt_dataset_code_stamp(): string {
	$files = array_merge( glob( dirname( __DIR__ ) . '/*.php' ) ?: [], glob( __DIR__ . '/*.php' ) ?: [] );
	$parts = [];
	foreach ( $files as $file ) {
		$parts[] = basename( $file ) . ':' . filemtime( $file );
	}
	return md5( implode( "\n", $parts ) );
}

function pt_dataset_flush(): void {
	delete_transient( PT_DATASET_TRANSIENT );
}

function pt_dataset_flush_for_post( $post_id ): void {
	if ( in_array( get_post_type( $post_id ), PT_POST_TYPES, true ) ) {
		pt_dataset_flush();
	}
}

// Post fields, status and deletion.
add_action( 'save_post', 'pt_dataset_flush_for_post' );
add_action( 'delete_post', 'pt_dataset_flush_for_post' );

// Field values written without a post save, such as from the Marker Map.
foreach ( [ 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ] as $pt_meta_hook ) {
	add_action( $pt_meta_hook, function ( $meta_id, $post_id ) {
		pt_dataset_flush_for_post( $post_id );
	}, 10, 2 );
}

// Service types are the category terms.
foreach ( [ 'created_category', 'edited_category', 'delete_category' ] as $pt_term_hook ) {
	add_action( $pt_term_hook, 'pt_dataset_flush' );
}

// The options page (PDF links, their heading, the info link).
add_action( 'acf/save_post', function ( $post_id ) {
	if ( 'options' === $post_id ) {
		pt_dataset_flush();
	}
}, 20 );

/**
 * Published posts of one type, in slug order so the response is stable.
 *
 * @return WP_Post[]
 */
function pt_dataset_posts( string $post_type ): array {
	return get_posts( [
		'post_type'        => $post_type,
		'post_status'      => 'publish',
		'numberposts'      => -1,
		'orderby'          => 'name',
		'order'            => 'ASC',
		'suppress_filters' => true,
	] );
}

/**
 * A text value, or an empty string when there is none.
 */
function pt_dataset_text( $value ): string {
	return is_string( $value ) ? $value : '';
}

/**
 * A link, when it is an absolute http or https address, otherwise null, so a
 * `javascript:` or other value saved in a field never reaches a link on the
 * site.
 */
function pt_dataset_url( $value ): ?string {
	$url = trim( pt_dataset_text( $value ) );
	$scheme = strtolower( (string) wp_parse_url( $url, PHP_URL_SCHEME ) );
	return in_array( $scheme, [ 'http', 'https' ], true ) ? $url : null;
}

/**
 * The post ID a post object field holds. Some routes still store the
 * operator as a one-item list, from when the field allowed several.
 */
function pt_dataset_post_id( $value ): int {
	return (int) ( is_array( $value ) ? reset( $value ) : $value );
}

function pt_dataset_build(): array {
	$regions   = pt_dataset_posts( 'regions' );
	$places    = pt_dataset_posts( 'markers' );
	$routes    = pt_dataset_posts( 'routes' );
	$operators = pt_dataset_posts( 'providers' );

	$region_slugs   = wp_list_pluck( $regions, 'post_name', 'ID' );
	$operator_slugs = wp_list_pluck( $operators, 'post_name', 'ID' );
	$place_slugs    = wp_list_pluck( $places, 'post_name', 'ID' );

	$data = [
		'places'       => [],
		'routes'       => [],
		'operators'    => [],
		'serviceTypes' => [],
		'regions'      => [],
		'ads'          => pt_dataset_ads( $place_slugs, $region_slugs ),
		'options'      => pt_dataset_options(),
	];

	foreach ( $places as $place ) {
		$region_id        = pt_dataset_post_id( get_field( 'region', $place->ID, false ) );
		$data['places'][] = [
			'slug'     => $place->post_name,
			'title'    => $place->post_title,
			'region'   => $region_slugs[ $region_id ] ?? '',
			'toursUrl' => pt_dataset_url( get_field( 'sales_url', $place->ID ) ),
		];
	}

	$operator_colours = [];
	foreach ( $operators as $operator ) {
		$terms = get_the_terms( $operator->ID, 'category' );
		$logo  = get_field( 'logo', $operator->ID );
		$colour = pt_dataset_text( get_field( 'color', $operator->ID ) );

		$operator_colours[ $operator->ID ] = $colour;
		$data['operators'][]              = [
			'slug'        => $operator->post_name,
			'title'       => $operator->post_title,
			'description' => pt_dataset_text( get_field( 'description', $operator->ID ) ),
			'phone'       => pt_dataset_text( get_field( 'phone', $operator->ID ) ),
			'website'     => pt_dataset_url( get_field( 'url', $operator->ID ) ) ?? '',
			'logo'        => is_array( $logo ) ? pt_dataset_url( $logo['url'] ?? null ) : null,
			'colour'      => $colour,
			'partner'     => 'partner' === get_field( 'provider_status', $operator->ID ),
			'serviceType' => is_array( $terms ) && $terms ? $terms[0]->slug : '',
		];
	}

	foreach ( $routes as $route ) {
		$operator_id  = pt_dataset_post_id( get_field( 'provider', $route->ID, false ) );
		$destinations = get_field( 'destinations', $route->ID ) ?: [];
		$mode_flags   = get_field( 'ferry', $route->ID ) ?: [];
		$priority     = get_field( 'priority', $route->ID );

		if ( in_array( 'isflight', $mode_flags, true ) ) {
			$mode = 'flight';
		} elseif ( in_array( 'iscarferry', $mode_flags, true ) ) {
			// A car ferry carries foot passengers too, so it wins when both are ticked.
			$mode = 'carFerry';
		} elseif ( in_array( 'isferry', $mode_flags, true ) ) {
			$mode = 'ferry';
		} else {
			$mode = 'bus';
		}

		$data['routes'][] = [
			'slug'            => $route->post_name,
			'number'          => pt_dataset_text( get_field( 'number', $route->ID ) ),
			'title'           => $route->post_title,
			'alternativeName' => pt_dataset_text( get_field( 'route_name', $route->ID ) ),
			'start'           => pt_dataset_text( $destinations['start_point'] ?? null ),
			'end'             => pt_dataset_text( $destinations['end_point'] ?? null ),
			'placeSlugs'      => pt_dataset_route_places( $route->ID, $place_slugs ),
			'operatorSlug'    => $operator_slugs[ $operator_id ] ?? '',
			'colour'          => pt_dataset_text( get_field( 'color', $route->ID ) ) ?: ( $operator_colours[ $operator_id ] ?? '' ),
			'mode'            => $mode,
			'oneWay'          => in_array( 'oneway', get_field( 'one_way_route', $route->ID ) ?: [], true ),
			'priority'        => is_numeric( $priority ) ? (int) $priority : 4,
			'website'         => pt_dataset_url( get_field( 'route_url', $route->ID ) ) ?? '',
			'bookingUrl'      => pt_dataset_url( get_field( 'sales_url', $route->ID ) ) ?? '',
			'hasTickets'      => (bool) pt_tours_ids( get_field( 'ticket_ids', $route->ID, false ) ),
		];
	}

	$terms = get_terms( [
		'taxonomy'   => 'category',
		'hide_empty' => false,
		'orderby'    => 'term_id',
	] );
	// WordPress always keeps its default category. It is a service type only
	// while an operator is still filed under it.
	$default_term = (int) get_option( 'default_category' );
	$used_types   = array_column( $data['operators'], 'serviceType' );
	$sort_keys    = [];
	foreach ( is_array( $terms ) ? $terms : [] as $term ) {
		if ( $term->term_id === $default_term && ! in_array( $term->slug, $used_types, true ) ) {
			continue;
		}
		$position               = get_term_meta( $term->term_id, 'position', true );
		$prebooking             = get_term_meta( $term->term_id, 'prebooking', true );
		$data['serviceTypes'][] = [
			'slug'       => $term->slug,
			'name'       => $term->name,
			'season'     => trim( pt_dataset_text( get_term_meta( $term->term_id, 'season', true ) ) ),
			// 'with', 'without', or null when the service type does not say.
			'prebooking' => in_array( $prebooking, [ 'with', 'without' ], true ) ? $prebooking : null,
			'position'   => is_numeric( $position ) ? (int) $position : 0,
		];
		$sort_keys[ $term->slug ] = is_numeric( $position ) ? [ 0, (int) $position ] : [ 1, 0 ];
	}
	// In their set order, a service type with no position yet after those
	// with one. The sort is stable, so the term order breaks ties.
	usort( $data['serviceTypes'], fn ( $a, $b ) => $sort_keys[ $a['slug'] ] <=> $sort_keys[ $b['slug'] ] );

	foreach ( $regions as $region ) {
		$data['regions'][] = [
			'slug' => $region->post_name,
			'name' => $region->post_title,
		];
	}

	return [ 'version' => substr( sha1( wp_json_encode( $data ) ), 0, 12 ) ] + $data;
}

/**
 * The slugs of the places a route serves, in its order, a place it visits
 * twice listed twice. A place that is not published is listed as
 * `missing:{id}`, so the site's build names it in its integrity check rather
 * than the route losing a stop without a word.
 *
 * @param array<int, string> $place_slugs Published places' slugs by ID.
 */
function pt_dataset_route_places( int $route_id, array $place_slugs ): array {
	$slugs = [];
	foreach ( get_field( 'places', $route_id, false ) ?: [] as $place_id ) {
		$slugs[] = $place_slugs[ (int) $place_id ] ?? 'missing:' . (int) $place_id;
	}
	return $slugs;
}

function pt_dataset_options(): array {
	$pdf_links = [];
	foreach ( get_field( 'download_pdf_links', 'options' ) ?: [] as $row ) {
		$pdf_links[] = [
			'title' => pt_dataset_text( $row['link_title'] ?? null ),
			'url'   => pt_dataset_url( $row['file'] ?? null ) ?? '',
		];
	}

	$info = get_field( 'info_link', 'options' ) ?: [];

	return [
		'pdfLinks'   => $pdf_links,
		'pdfHeading' => pt_dataset_text( get_field( 'pdf_links_title', 'options' ) ),
		'infoLink'   => [
			'title' => pt_dataset_text( $info['link_title'] ?? null ),
			'url'   => pt_dataset_url( $info['link_url'] ?? null ) ?? '',
		],
	];
}
