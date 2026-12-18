<?php
/**
 * Migration: the TourDesk data Arnór approved on /dev/tourdesk (TourDesk
 * ticket 06). Writes the place coordinates from data/place-coordinates.json
 * and the route tickets and the place, region and site picks from
 * data/tourdesk-picks.json. Only approved entries are written, and only into
 * an empty field, so a value edited in WordPress since is left alone. What it
 * wrote is kept in the option pt_tourdesk_data_written.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// After the route review migration (23), which adds the airport places.
add_action( 'init', 'pt_migrate_tourdesk_data', 24 );
function pt_migrate_tourdesk_data(): void {
	if ( ! pt_migration_claim( 'pt_migration_tourdesk_data' ) ) {
		return;
	}

	$data        = dirname( __DIR__ ) . '/data';
	$coordinates = json_decode( (string) file_get_contents( "$data/place-coordinates.json" ), true );
	$picks       = json_decode( (string) file_get_contents( "$data/tourdesk-picks.json" ), true );
	$written     = [];

	foreach ( is_array( $coordinates ) ? $coordinates : [] as $slug => $point ) {
		if ( 'approved' !== ( $point['status'] ?? '' ) || ! is_numeric( $point['lat'] ?? null ) || ! is_numeric( $point['lng'] ?? null ) ) {
			continue;
		}
		$place = pt_cleanup_post( 'markers', (string) $slug );
		if ( ! $place ) {
			continue;
		}
		foreach ( [ 'latitude' => $point['lat'], 'longitude' => $point['lng'] ] as $name => $value ) {
			if ( pt_tourdesk_data_fill( $place->ID, $name, (string) $value, PT_TOURS_FIELD_KEYS[ $name ] ) ) {
				$written[] = "place $slug $name";
			}
		}
	}

	$lists = [
		[ 'routes', 'ticket_ids', PT_TOURS_FIELD_KEYS['ticket_ids'], array_map( fn ( $route ) => $route['tickets'] ?? [], (array) ( $picks['routes'] ?? [] ) ) ],
		[ 'markers', 'tour_picks', PT_TOURS_FIELD_KEYS['place_picks'], (array) ( $picks['places'] ?? [] ) ],
		[ 'regions', 'tour_picks', PT_TOURS_FIELD_KEYS['region_picks'], (array) ( $picks['regions'] ?? [] ) ],
	];
	foreach ( $lists as [ $post_type, $name, $key, $entries ] ) {
		foreach ( $entries as $slug => $tickets ) {
			$ids  = pt_tourdesk_data_ids( $tickets );
			$post = $ids ? pt_cleanup_post( $post_type, (string) $slug ) : null;
			if ( $post && pt_tourdesk_data_fill( $post->ID, $name, $ids, $key ) ) {
				$written[] = "$post_type $slug $name";
			}
		}
	}

	$ids = pt_tourdesk_data_ids( $picks['site'] ?? [] );
	if ( $ids && '' === (string) get_option( 'options_site_tour_picks', '' ) ) {
		update_option( 'options_site_tour_picks', $ids, false );
		update_option( '_options_site_tour_picks', PT_TOURS_FIELD_KEYS['site_tour_picks'], false );
		$written[] = 'site site_tour_picks';
	}

	update_option( 'pt_tourdesk_data_written', $written, false );
	error_log( 'pt_migration_tourdesk_data wrote ' . count( $written ) . ' fields' );
	pt_dataset_flush();
	pt_tours_flush();
}

/**
 * The approved ticket ids of a list of entries, one per line.
 */
function pt_tourdesk_data_ids( $entries ): string {
	$ids = [];
	foreach ( is_array( $entries ) ? $entries : [] as $entry ) {
		if ( 'approved' === ( $entry['status'] ?? '' ) ) {
			$ids[] = (string) ( $entry['id'] ?? '' );
		}
	}
	return implode( "\n", pt_tours_ids( implode( "\n", $ids ) ) );
}

/**
 * Stores a field value when the field is empty. Answers whether it did.
 */
function pt_tourdesk_data_fill( int $post_id, string $name, string $value, string $field_key ): bool {
	if ( '' === $value || '' !== (string) get_post_meta( $post_id, $name, true ) ) {
		return false;
	}
	pt_store_acf_meta( 'post', $post_id, $name, $value, $field_key );
	return true;
}
