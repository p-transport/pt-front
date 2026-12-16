<?php
/**
 * Ads: the maintainer's own placements, for one place, one region or the
 * whole site. The site shows one on the map and one in the panel, choosing
 * an ad for the selected place over one for its region, and that over a
 * general one. Saving or deleting an ad clears the dataset cache, as `ads`
 * is one of PT_POST_TYPES.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'init', 'pt_register_ads_post_type' );
function pt_register_ads_post_type(): void {
	register_post_type( 'ads', [
		'label'         => 'Ads',
		'labels'        => pt_post_type_labels( 'Ads', 'Ad' ),
		// Ads have no pages of their own; they reach the site in the dataset.
		'public'        => false,
		'show_ui'       => true,
		'show_in_rest'  => false,
		'has_archive'   => false,
		'menu_position' => 20,
		'menu_icon'     => 'dashicons-megaphone',
		'supports'      => [ 'title' ],
	] );
}

const PT_AD_FIELD_KEYS = [
	'text'   => 'field_pt_ad_text',
	'link'   => 'field_pt_ad_link',
	'image'  => 'field_pt_ad_image',
	'region' => 'field_pt_ad_region',
	'place'  => 'field_pt_ad_place',
	'active' => 'field_pt_ad_active',
];

add_action( 'acf/init', 'pt_register_ad_fields' );
function pt_register_ad_fields(): void {
	acf_add_local_field_group( [
		'key'      => 'group_pt_ad',
		'title'    => 'Ad',
		'fields'   => [
			[
				'key'          => PT_AD_FIELD_KEYS['text'],
				'label'        => 'Text',
				'name'         => 'text',
				'type'         => 'text',
				'instructions' => 'One line under the title.',
				'required'     => 1,
			],
			[
				'key'          => PT_AD_FIELD_KEYS['link'],
				'label'        => 'Link',
				'name'         => 'link',
				'type'         => 'url',
				'instructions' => 'Where the ad leads. It opens in a new tab.',
				'required'     => 1,
			],
			[
				'key'           => PT_AD_FIELD_KEYS['image'],
				'label'         => 'Image',
				'name'          => 'image',
				'type'          => 'image',
				'instructions'  => 'Optional. Shown small beside the title, as decoration: put everything the traveller needs to read in the title and text.',
				'return_format' => 'array',
				'preview_size'  => 'thumbnail',
				'mime_types'    => 'jpg, jpeg, png, webp, svg',
			],
			[
				'key'           => PT_AD_FIELD_KEYS['region'],
				'label'         => 'Region',
				'name'          => 'region',
				'type'          => 'post_object',
				'instructions'  => 'Optional. Show the ad only for places in this region. Leave both region and place empty for an ad on the whole site.',
				'post_type'     => [ 'regions' ],
				'allow_null'    => 1,
				'multiple'      => 0,
				'return_format' => 'id',
				'ui'            => 1,
			],
			[
				'key'           => PT_AD_FIELD_KEYS['place'],
				'label'         => 'Place',
				'name'          => 'place',
				'type'          => 'post_object',
				'instructions'  => 'Optional. Show the ad only for this place. A place ad wins over a region ad, which wins over an ad on the whole site. When several ads fit equally, the one whose title comes first in alphabetical order is shown first.',
				'post_type'     => [ 'markers' ],
				'allow_null'    => 1,
				'multiple'      => 0,
				'return_format' => 'id',
				'ui'            => 1,
			],
			[
				'key'           => PT_AD_FIELD_KEYS['active'],
				'label'         => 'Active',
				'name'          => 'active',
				'type'          => 'true_false',
				'instructions'  => 'Only active ads are shown.',
				'default_value' => 1,
				'ui'            => 1,
			],
		],
		'location' => [
			[
				[
					'param'    => 'post_type',
					'operator' => '==',
					'value'    => 'ads',
				],
			],
		],
		'active'   => true,
	] );
}

/**
 * The active ads, in the dataset's shape. An ad for a place or region that
 * is no longer published is left out, so that it does not turn into an ad
 * for the whole site.
 *
 * @param array<int, string> $place_slugs  Published places' slugs by ID.
 * @param array<int, string> $region_slugs Published regions' slugs by ID.
 */
function pt_dataset_ads( array $place_slugs, array $region_slugs ): array {
	$ads = [];
	foreach ( pt_dataset_posts( 'ads' ) as $ad ) {
		$link = pt_dataset_text( get_field( 'link', $ad->ID ) );
		if ( ! get_field( 'active', $ad->ID ) || '' === $link ) {
			continue;
		}

		$place_id  = pt_dataset_post_id( get_field( 'place', $ad->ID, false ) );
		$region_id = pt_dataset_post_id( get_field( 'region', $ad->ID, false ) );
		if ( ( $place_id && ! isset( $place_slugs[ $place_id ] ) ) || ( $region_id && ! isset( $region_slugs[ $region_id ] ) ) ) {
			continue;
		}

		$image = get_field( 'image', $ad->ID );
		$ads[] = [
			'slug'   => $ad->post_name,
			'title'  => $ad->post_title,
			'text'   => pt_dataset_text( get_field( 'text', $ad->ID ) ),
			'link'   => $link,
			'image'  => is_array( $image ) ? pt_dataset_optional( $image['url'] ?? null ) : null,
			'region' => $region_id ? $region_slugs[ $region_id ] : null,
			'place'  => $place_id ? $place_slugs[ $place_id ] : null,
		];
	}
	return $ads;
}

/**
 * The airport-transfer ad the old site had in its code, as a record.
 */
const PT_AD_SEEDS = [
	'airport-transfer' => [
		'title' => 'Book your airport transfer',
		'text'  => 'Flybus and Airport Direct between Keflavík Airport and Reykjavík',
		'link'  => 'https://publictransport.tourdesk.is/Transportation/Transfer?searchParameter=%22airport%20direct%22%20%22flybus%22',
	],
];

/**
 * Migration: creates the seeded ads. Runs once per site, and skips an ad
 * whose slug is already taken, in any status, so running it again changes
 * nothing and an ad the maintainer deleted is not brought back.
 */
add_action( 'init', 'pt_migrate_ads', 23 );
function pt_migrate_ads(): void {
	if ( get_option( 'pt_migration_ads' ) ) {
		return;
	}

	foreach ( PT_AD_SEEDS as $slug => $seed ) {
		$existing = get_posts( [
			'post_type'        => 'ads',
			'name'             => $slug,
			'post_status'      => [ 'publish', 'future', 'draft', 'pending', 'private', 'trash' ],
			'numberposts'      => 1,
			'suppress_filters' => true,
		] );
		if ( $existing ) {
			continue;
		}
		$id = wp_insert_post( [
			'post_type'   => 'ads',
			'post_status' => 'publish',
			'post_name'   => $slug,
			'post_title'  => $seed['title'],
		] );
		if ( ! $id || is_wp_error( $id ) ) {
			continue;
		}
		// Stored as ACF stores a field: the value and its field key.
		foreach ( [ 'text' => $seed['text'], 'link' => $seed['link'], 'image' => '', 'region' => '', 'place' => '', 'active' => '1' ] as $name => $value ) {
			update_post_meta( $id, $name, $value );
			update_post_meta( $id, '_' . $name, PT_AD_FIELD_KEYS[ $name ] );
		}
	}

	update_option( 'pt_migration_ads', 1, false );
	pt_dataset_flush();
}
