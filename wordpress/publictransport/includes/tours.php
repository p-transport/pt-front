<?php
/**
 * TourDesk tickets and tours: the ticket-id and coordinate fields, and
 * GET /wp-json/pt/v2/tours?route={slug} or ?place={slug}, which answers the
 * cards a route's or a place's panel shows. The plugin calls TourDesk's
 * read-only search with the key in PT_TOURDESK_API_KEY (wp-config.php), caches
 * what it gets, and serves its own copies of the photos. It never books.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const PT_TOURDESK_SEARCH_URL = 'https://api.tourdesk.io/api/v1.0/TourSearch';
const PT_TOURS_TIMEOUT       = 8;
const PT_TOURS_MAX_TICKETS   = 8;
const PT_TOURS_MAX_TOURS     = 12;
// Rings around a place, in metres, tried in order until one has tours.
const PT_TOURS_RINGS         = [ 10000, 30000, 60000 ];
const PT_TOURS_PHOTO_DIR     = 'pt-tours';
const PT_TOURS_PHOTO_WIDTH   = 480;
const PT_TOURS_PHOTO_MAX     = 5 * MB_IN_BYTES;
const PT_TOURS_PHOTO_QUEUE   = 'pt_tours_photo_queue';
const PT_TOURS_GENERATION    = 'pt_tours_generation';
// A ticket id, `activityId-providerId`, such as 15501-1, for use in a regex.
const PT_TOURS_ID_PATTERN    = '\d+-\d+';

const PT_TOURS_FIELD_KEYS = [
	'latitude'        => 'field_pt_place_latitude',
	'longitude'       => 'field_pt_place_longitude',
	'place_picks'     => 'field_pt_place_tour_picks',
	'ticket_ids'      => 'field_pt_route_ticket_ids',
	'region_picks'    => 'field_pt_region_tour_picks',
	'site_tour_picks' => 'field_pt_site_tour_picks',
];

const PT_TOURS_IDS_HELP = 'TourDesk ticket ids, such as 15501-1, separated by commas or new lines. Anything else is ignored.';

add_action( 'acf/init', 'pt_register_tour_fields' );
function pt_register_tour_fields(): void {
	$group = function ( string $key, array $fields, string $param, string $value ): void {
		acf_add_local_field_group( [
			'key'      => $key,
			'title'    => 'TourDesk',
			'fields'   => $fields,
			'location' => [ [ [ 'param' => $param, 'operator' => '==', 'value' => $value ] ] ],
			'position' => 'normal',
			'active'   => true,
		] );
	};
	$ids = fn ( string $key, string $label, string $name, string $instructions ) => [
		'key'          => $key,
		'label'        => $label,
		'name'         => $name,
		'type'         => 'textarea',
		'instructions' => $instructions . ' ' . PT_TOURS_IDS_HELP,
		'rows'         => 3,
		'new_lines'    => '',
	];

	$group( 'group_pt_place_tours', [
		[
			'key'          => PT_TOURS_FIELD_KEYS['latitude'],
			'label'        => 'Latitude',
			'name'         => 'latitude',
			'type'         => 'number',
			'instructions' => 'Where the place is, in decimal degrees, such as 64.1466. Used to find tours near it.',
			'min'          => -90,
			'max'          => 90,
			'step'         => 'any',
		],
		[
			'key'          => PT_TOURS_FIELD_KEYS['longitude'],
			'label'        => 'Longitude',
			'name'         => 'longitude',
			'type'         => 'number',
			'instructions' => 'In decimal degrees, negative west of Greenwich, such as -21.9426.',
			'min'          => -180,
			'max'          => 180,
			'step'         => 'any',
		],
		$ids( PT_TOURS_FIELD_KEYS['place_picks'], 'Picked tours', 'tour_picks', 'Tours shown for this place before the ones near it.' ),
	], 'post_type', 'markers' );

	$group( 'group_pt_route_tickets', [
		$ids( PT_TOURS_FIELD_KEYS['ticket_ids'], 'Tickets', 'ticket_ids', 'The tickets for this route.' ),
	], 'post_type', 'routes' );

	$group( 'group_pt_region_tours', [
		$ids( PT_TOURS_FIELD_KEYS['region_picks'], 'Picked tours', 'tour_picks', 'Tours shown for a place in this region that has no picks and no tours near it.' ),
	], 'post_type', 'regions' );

	$group( 'group_pt_site_tours', [
		$ids( PT_TOURS_FIELD_KEYS['site_tour_picks'], 'Picked tours for the whole site', 'site_tour_picks', 'Tours shown for a place when neither it nor its region has any.' ),
	], 'options_page', 'acf-options' );
}

/**
 * The ticket ids in a field's text, in their order, without repeats. Only ids
 * of the `activityId-providerId` form count.
 *
 * @return string[]
 */
function pt_tours_ids( $text ): array {
	if ( ! is_string( $text ) ) {
		return [];
	}
	$ids = preg_split( '/[\s,]+/', $text, -1, PREG_SPLIT_NO_EMPTY ) ?: [];
	return array_values( array_unique( array_filter( $ids, fn ( $id ) => 1 === preg_match( '/^' . PT_TOURS_ID_PATTERN . '$/', $id ) ) ) );
}

/**
 * The key, or null when wp-config.php does not define one. It is only ever
 * put in the header of a call to TourDesk.
 */
function pt_tourdesk_key(): ?string {
	$key = defined( 'PT_TOURDESK_API_KEY' ) ? constant( 'PT_TOURDESK_API_KEY' ) : null;
	return is_string( $key ) && '' !== $key ? $key : null;
}

/**
 * One TourDesk search, cached for an hour by its request. Answers the items
 * found, or null when TourDesk failed, timed out or answered something else.
 * After one failure the rest of the request makes no further calls, so a
 * TourDesk outage costs a request one timeout, not one per search.
 *
 * @return array[]|null
 */
function pt_tourdesk_search( array $body ): ?array {
	// The prefix moves on when the items kept change, so old copies are not read.
	$cache_key = 'pt_td2_' . md5( wp_json_encode( $body ) );
	$cached    = get_transient( $cache_key );
	if ( is_array( $cached ) ) {
		return $cached;
	}
	$key = pt_tourdesk_key();
	if ( pt_tourdesk_down() || null === $key ) {
		return null;
	}

	$response = wp_remote_post( PT_TOURDESK_SEARCH_URL, [
		'timeout' => PT_TOURS_TIMEOUT,
		'headers' => [
			'ApiKey'       => $key,
			'Content-Type' => 'application/json',
			'Accept'       => 'application/json',
		],
		'body'    => wp_json_encode( $body ),
	] );
	$json = is_wp_error( $response ) || 200 !== wp_remote_retrieve_response_code( $response )
		? null
		: json_decode( wp_remote_retrieve_body( $response ), true );
	if ( ! is_array( $json ) || ! is_array( $json['activities'] ?? null ) ) {
		error_log( 'pt_tours: TourDesk search failed: ' . ( is_wp_error( $response ) ? $response->get_error_message() : 'HTTP ' . wp_remote_retrieve_response_code( $response ) ) );
		pt_tourdesk_down( true );
		return null;
	}

	// Only what a card uses is kept.
	$items = [];
	foreach ( $json['activities'] as $activity ) {
		if ( ! is_array( $activity ) ) {
			continue;
		}
		$item = [];
		foreach ( [ 'uniqueKey', 'title', 'vendor', 'price', 'currency', 'formattedPrice', 'durationFormatted', 'tourUrl', 'photoUrl' ] as $name ) {
			$item[ $name ] = is_scalar( $activity[ $name ] ?? null ) ? trim( (string) $activity[ $name ] ) : '';
		}
		$items[] = $item;
	}
	set_transient( $cache_key, $items, HOUR_IN_SECONDS );
	return $items;
}

/**
 * Whether a link is https on tourdesk.is or one of its subdomains.
 */
function pt_tours_is_tourdesk_url( string $url ): bool {
	$parts = wp_parse_url( $url );
	$host  = strtolower( (string) ( $parts['host'] ?? '' ) );
	return 'https' === strtolower( (string) ( $parts['scheme'] ?? '' ) )
		&& ( 'tourdesk.is' === $host || str_ends_with( $host, '.tourdesk.is' ) );
}

/**
 * The cards for search items, without items that are not of the right form.
 * A card keeps its photo's source address under `_photo` until it is sent.
 *
 * @param array[] $items
 * @return array[]
 */
function pt_tours_cards( array $items ): array {
	$cards = [];
	foreach ( $items as $item ) {
		if ( ! pt_tours_ids( $item['uniqueKey'] ) || '' === $item['title'] || ! pt_tours_is_tourdesk_url( $item['tourUrl'] ) ) {
			continue;
		}
		$cards[] = [
			'id'       => $item['uniqueKey'],
			'title'    => $item['title'],
			'vendor'   => $item['vendor'],
			'price'    => pt_tours_price( $item ),
			'duration' => $item['durationFormatted'],
			'url'      => $item['tourUrl'],
			'_photo'   => $item['photoUrl'],
		];
	}
	return $cards;
}

/**
 * A search item's price in English style, such as "4,320 ISK", or TourDesk's
 * own formatted price when the number or the currency is missing.
 */
function pt_tours_price( array $item ): string {
	$price    = $item['price'] ?? '';
	$currency = $item['currency'] ?? '';
	if ( ! is_numeric( $price ) || (float) $price <= 0 || '' === $currency ) {
		return $item['formattedPrice'];
	}
	// Whole units: prices are ISK, which TourDesk shows without decimals.
	return number_format( (float) $price ) . ' ' . $currency;
}

/**
 * The cards for a list of ticket ids that TourDesk still returns, in the
 * list's order, at most $limit.
 *
 * @param string[] $ids
 * @return array[]
 */
function pt_tours_by_ids( array $ids, int $limit ): array {
	if ( ! $ids ) {
		return [];
	}
	$ids   = array_slice( $ids, 0, 50 );
	$items = pt_tourdesk_search( [ 'activityIds' => $ids, 'page' => 0, 'pageSize' => count( $ids ) ] ) ?? [];
	$found = [];
	foreach ( pt_tours_cards( $items ) as $card ) {
		$found[ $card['id'] ] = $card;
	}
	$cards = [];
	foreach ( $ids as $id ) {
		if ( isset( $found[ $id ] ) ) {
			$cards[] = $found[ $id ];
		}
	}
	return array_slice( $cards, 0, $limit );
}

/**
 * A place's tours: its picks, else the tours in the nearest ring that has
 * any, else its region's picks, else the site's picks.
 *
 * @return array[]
 */
function pt_tours_for_place( int $place_id ): array {
	$cards = pt_tours_by_ids( pt_tours_ids( get_field( 'tour_picks', $place_id, false ) ), PT_TOURS_MAX_TOURS );
	if ( $cards ) {
		return $cards;
	}

	$lat = get_field( 'latitude', $place_id, false );
	$lng = get_field( 'longitude', $place_id, false );
	if ( is_numeric( $lat ) && is_numeric( $lng ) && abs( (float) $lat ) <= 90 && abs( (float) $lng ) <= 180 ) {
		foreach ( PT_TOURS_RINGS as $radius ) {
			$items = pt_tourdesk_search( [
				'geolocation' => [ 'lat' => (float) $lat, 'lon' => (float) $lng, 'radius' => $radius ],
				'page'        => 0,
				'pageSize'    => PT_TOURS_MAX_TOURS,
			] );
			$cards = array_slice( pt_tours_cards( $items ?? [] ), 0, PT_TOURS_MAX_TOURS );
			if ( $cards ) {
				return $cards;
			}
		}
	}

	$region_id = pt_dataset_post_id( get_field( 'region', $place_id, false ) );
	if ( $region_id && 'publish' === get_post_status( $region_id ) ) {
		$cards = pt_tours_by_ids( pt_tours_ids( get_field( 'tour_picks', $region_id, false ) ), PT_TOURS_MAX_TOURS );
		if ( $cards ) {
			return $cards;
		}
	}

	return pt_tours_by_ids( pt_tours_ids( get_field( 'site_tour_picks', 'options', false ) ), PT_TOURS_MAX_TOURS );
}

/**
 * A route's tickets, and the tours of its first and last place taken in turn,
 * so both ends are represented, without repeats and without its own tickets.
 */
function pt_tours_for_route( int $route_id ): array {
	$ticket_ids = pt_tours_ids( get_field( 'ticket_ids', $route_id, false ) );
	$tickets    = pt_tours_by_ids( $ticket_ids, PT_TOURS_MAX_TICKETS );

	$place_ids = array_values( array_filter(
		array_map( 'intval', get_field( 'places', $route_id, false ) ?: [] ),
		fn ( $id ) => 'publish' === get_post_status( $id ) && 'markers' === get_post_type( $id )
	) );
	$ends = $place_ids ? array_unique( [ reset( $place_ids ), end( $place_ids ) ] ) : [];

	$lists = array_map( 'pt_tours_for_place', $ends );
	$tours = [];
	$seen  = array_flip( $ticket_ids );
	for ( $i = 0; $lists && $i < max( array_map( 'count', $lists ) ); $i++ ) {
		foreach ( $lists as $list ) {
			$card = $list[ $i ] ?? null;
			if ( null !== $card && ! isset( $seen[ $card['id'] ] ) ) {
				$seen[ $card['id'] ] = true;
				$tours[]             = $card;
			}
		}
	}

	return [ 'tickets' => $tickets, 'tours' => array_slice( $tours, 0, PT_TOURS_MAX_TOURS ) ];
}

add_action( 'rest_api_init', 'pt_tours_register_route' );
function pt_tours_register_route(): void {
	register_rest_route( 'pt/v2', 'tours', [
		'methods'             => 'GET',
		'callback'            => 'pt_tours_response',
		'permission_callback' => '__return_true',
		'args'                => [
			'route' => [ 'type' => 'string' ],
			'place' => [ 'type' => 'string' ],
		],
	] );
}

/**
 * @return WP_REST_Response|WP_Error
 */
function pt_tours_response( WP_REST_Request $request ) {
	$route_slug = (string) $request->get_param( 'route' );
	$place_slug = (string) $request->get_param( 'place' );
	$post_type  = '' !== $route_slug ? 'routes' : 'markers';
	$slug       = '' !== $route_slug ? $route_slug : $place_slug;

	$posts = '' === $slug ? [] : get_posts( [
		'post_type'        => $post_type,
		'name'             => $slug,
		'post_status'      => 'publish',
		'numberposts'      => 1,
		'suppress_filters' => true,
	] );
	if ( ! $posts ) {
		return new WP_Error( 'pt_tours_not_found', 'No such route or place.', [ 'status' => 404 ] );
	}
	$post_id = $posts[0]->ID;

	if ( null === pt_tourdesk_key() ) {
		$answer = [ 'tickets' => [], 'tours' => [] ];
	} else {
		// The cached answer is tied to the plugin's code, like the dataset's,
		// and to the generation the saves move on.
		$cache_key = 'pt_tours_' . md5( implode( '|', [ $post_type, $post_id, pt_dataset_code_stamp(), (int) get_option( PT_TOURS_GENERATION, 0 ) ] ) );
		$answer    = get_transient( $cache_key );
		if ( ! is_array( $answer ) ) {
			$answer = 'routes' === $post_type
				? pt_tours_for_route( $post_id )
				: [ 'tickets' => [], 'tours' => pt_tours_for_place( $post_id ) ];
			set_transient( $cache_key, $answer, pt_tourdesk_down() ? 5 * MINUTE_IN_SECONDS : HOUR_IN_SECONDS );
			pt_tours_note_photos( array_merge( $answer['tickets'], $answer['tours'] ) );
		}
	}

	$response = new WP_REST_Response( [
		'tickets' => array_map( 'pt_tours_public_card', $answer['tickets'] ),
		'tours'   => array_map( 'pt_tours_public_card', $answer['tours'] ),
	] );
	$response->header( 'Cache-Control', 'public, max-age=60' );
	return $response;
}

/**
 * Whether a TourDesk call failed during this request; true marks it so.
 */
function pt_tourdesk_down( bool $failed = false ): bool {
	static $down = false;
	$down = $down || $failed;
	return $down;
}

/**
 * A card as the site gets it: the photo is the address of the plugin's copy,
 * or null while there is none.
 */
function pt_tours_public_card( array $card ): array {
	$file = pt_tours_photo_file( $card['id'], $card['_photo'] ?? '' );
	unset( $card['_photo'] );
	$card['photo'] = null !== $file && file_exists( pt_tours_photo_dir() . '/' . $file )
		? pt_tours_photo_dir( 'baseurl' ) . '/' . $file
		: null;
	return $card;
}

/**
 * The folder of the photo copies, uploads/pt-tours: its path, or with
 * 'baseurl' its address.
 */
function pt_tours_photo_dir( string $base = 'basedir' ): string {
	return wp_upload_dir( null, false )[ $base ] . '/' . PT_TOURS_PHOTO_DIR;
}

/**
 * The name of a card's photo copy: the ticket id and a hash of the source
 * address, so a changed photo gets a new copy. Null when the source is not an
 * https address on cdn.tourdesk.io.
 */
function pt_tours_photo_file( string $id, string $source ): ?string {
	$parts = wp_parse_url( $source );
	if ( 'https' !== ( $parts['scheme'] ?? '' ) || 'cdn.tourdesk.io' !== strtolower( (string) ( $parts['host'] ?? '' ) ) ) {
		return null;
	}
	return $id . '-' . substr( md5( $source ), 0, 12 ) . '.jpg';
}

/**
 * Marks the photo copies an answer uses as used now, and queues the missing
 * ones for the background job. Nothing is downloaded here.
 *
 * @param array[] $cards
 */
function pt_tours_note_photos( array $cards ): void {
	$dir     = pt_tours_photo_dir();
	$missing = [];
	foreach ( $cards as $card ) {
		$file = pt_tours_photo_file( $card['id'], $card['_photo'] ?? '' );
		if ( null === $file ) {
			continue;
		}
		if ( file_exists( "$dir/$file" ) ) {
			touch( "$dir/$file" );
		} else {
			$missing[ $file ] = $card['_photo'];
		}
	}
	if ( ! $missing ) {
		return;
	}
	pt_tours_change_queue( fn ( array $queue ) => array_merge( $queue, $missing ) );
	if ( ! wp_next_scheduled( 'pt_tours_fetch_photos' ) ) {
		wp_schedule_single_event( time(), 'pt_tours_fetch_photos' );
	}
}

/**
 * Changes the photo queue to what $change returns for it, under a short lock,
 * so two requests queueing photos at once, or one and the background job, do
 * not overwrite each other's change. The lock is a row inserted only when
 * there is none, as WordPress's upgrader does; one older than 30 seconds is
 * taken as left behind. Answers false when the lock could not be had within
 * about a second; the queue is then unchanged.
 */
function pt_tours_change_queue( callable $change ): bool {
	global $wpdb;
	$lock = PT_TOURS_PHOTO_QUEUE . '_lock';
	$take = fn () => 1 === (int) $wpdb->query( $wpdb->prepare( "INSERT IGNORE INTO `$wpdb->options` ( `option_name`, `option_value`, `autoload` ) VALUES ( %s, %s, 'no' )", $lock, time() ) );
	for ( $try = 0; ! $take(); $try++ ) {
		if ( $try >= 10 ) {
			return false;
		}
		$since = $wpdb->get_var( $wpdb->prepare( "SELECT option_value FROM `$wpdb->options` WHERE option_name = %s", $lock ) );
		if ( null !== $since && (int) $since < time() - 30 ) {
			$wpdb->delete( $wpdb->options, [ 'option_name' => $lock ] );
		} else {
			usleep( 100000 );
		}
	}
	// Read the queue afresh: another request may have changed it since this one cached it.
	wp_cache_delete( PT_TOURS_PHOTO_QUEUE, 'options' );
	$queue = get_option( PT_TOURS_PHOTO_QUEUE, [] );
	update_option( PT_TOURS_PHOTO_QUEUE, $change( is_array( $queue ) ? $queue : [] ), false );
	$wpdb->delete( $wpdb->options, [ 'option_name' => $lock ] );
	return true;
}

/**
 * The background job: downloads the queued photos from cdn.tourdesk.io,
 * JPEG, PNG or WebP up to 5 MB, scales each to 480 px wide and saves it as a
 * JPEG under uploads/pt-tours/. A photo that fails is dropped from the queue;
 * the next answer that needs it queues it again.
 */
add_action( 'pt_tours_fetch_photos', 'pt_tours_fetch_photos' );
function pt_tours_fetch_photos(): void {
	$batch = [];
	$rest  = [];
	$taken = pt_tours_change_queue( function ( array $queue ) use ( &$batch, &$rest ) {
		$batch = array_slice( $queue, 0, 20, true );
		$rest  = array_diff_key( $queue, $batch );
		return $rest;
	} );
	if ( ! $taken || $rest ) {
		wp_schedule_single_event( time() + 60, 'pt_tours_fetch_photos' );
	}

	require_once ABSPATH . 'wp-admin/includes/file.php';
	$dir = pt_tours_photo_dir();
	if ( ! wp_mkdir_p( $dir ) ) {
		return;
	}
	foreach ( $batch as $file => $source ) {
		// Only a queued name that matches its source, on cdn.tourdesk.io.
		if ( ! preg_match( '/^(' . PT_TOURS_ID_PATTERN . ')-[0-9a-f]{12}\.jpg$/', (string) $file, $m ) || ! is_string( $source ) || pt_tours_photo_file( $m[1], $source ) !== $file || file_exists( "$dir/$file" ) ) {
			continue;
		}
		pt_tours_copy_photo( $source, "$dir/$file" );
	}
}

function pt_tours_copy_photo( string $source, string $target ): void {
	$tmp = wp_tempnam( 'pt-tours' );
	$response = wp_safe_remote_get( $source, [
		'timeout'             => 20,
		'redirection'         => 0,
		'stream'              => true,
		'filename'            => $tmp,
		'limit_response_size' => PT_TOURS_PHOTO_MAX + 1,
	] );
	$ok = ! is_wp_error( $response )
		&& 200 === wp_remote_retrieve_response_code( $response )
		&& filesize( $tmp ) <= PT_TOURS_PHOTO_MAX
		&& in_array( wp_get_image_mime( $tmp ), [ 'image/jpeg', 'image/png', 'image/webp' ], true );
	$editor = $ok ? wp_get_image_editor( $tmp ) : null;
	$saved  = false;
	if ( $editor && ! is_wp_error( $editor ) ) {
		$editor->resize( PT_TOURS_PHOTO_WIDTH, null );
		$saved = ! is_wp_error( $editor->save( $target, 'image/jpeg' ) );
	}
	if ( ! $saved ) {
		error_log( 'pt_tours: photo not saved: ' . basename( $target ) . ( $ok ? ' (could not be scaled or written)' : ' (download failed or not a JPEG, PNG or WebP up to 5 MB)' ) );
	}
	wp_delete_file( $tmp );
}

/**
 * The daily job: deletes photo copies no answer has used for 30 days.
 */
add_action( 'init', function () {
	if ( ! wp_next_scheduled( 'pt_tours_clean_photos' ) ) {
		wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', 'pt_tours_clean_photos' );
	}
} );
add_action( 'pt_tours_clean_photos', 'pt_tours_clean_photos' );
function pt_tours_clean_photos(): void {
	$dir = pt_tours_photo_dir();
	foreach ( glob( "$dir/*.jpg" ) ?: [] as $file ) {
		if ( filemtime( $file ) < time() - 30 * DAY_IN_SECONDS ) {
			wp_delete_file( $file );
		}
	}
}

/**
 * Saving a place, route or region, or the options page, moves the answers'
 * generation on, so every cached answer is rebuilt on its next request.
 * Searches stay cached: a changed list of ids is a different search.
 */
function pt_tours_flush(): void {
	update_option( PT_TOURS_GENERATION, (int) get_option( PT_TOURS_GENERATION, 0 ) + 1 );
}

function pt_tours_flush_for_post( $post_id ): void {
	if ( in_array( get_post_type( $post_id ), [ 'markers', 'routes', 'regions' ], true ) ) {
		pt_tours_flush();
	}
}

add_action( 'save_post', 'pt_tours_flush_for_post' );
add_action( 'delete_post', 'pt_tours_flush_for_post' );
foreach ( [ 'added_post_meta', 'updated_post_meta', 'deleted_post_meta' ] as $pt_meta_hook ) {
	add_action( $pt_meta_hook, function ( $meta_id, $post_id, $meta_key ) {
		// The edit lock changes while a post is only open in the editor.
		if ( '_edit_lock' !== $meta_key ) {
			pt_tours_flush_for_post( $post_id );
		}
	}, 10, 3 );
}
add_action( 'acf/save_post', function ( $post_id ) {
	if ( 'options' === $post_id ) {
		pt_tours_flush();
	}
}, 20 );
// The site's picks written without the options page, such as by a migration.
foreach ( [ 'add_option_options_site_tour_picks', 'update_option_options_site_tour_picks', 'delete_option_options_site_tour_picks' ] as $pt_option_hook ) {
	add_action( $pt_option_hook, 'pt_tours_flush' );
}
