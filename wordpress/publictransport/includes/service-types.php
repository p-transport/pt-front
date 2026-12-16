<?php
/**
 * Service types are the category terms operators are filed under. Each one
 * carries a season text, whether it runs with or without pre-booking (or
 * does not say), and a position in the operator list, edited on the
 * category's screen in WordPress.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_action( 'acf/init', 'pt_register_service_type_fields' );
function pt_register_service_type_fields(): void {
	acf_add_local_field_group( [
		'key'      => 'group_pt_service_type',
		'title'    => 'Service type',
		'fields'   => [
			[
				'key'          => 'field_pt_service_type_season',
				'label'        => 'Season',
				'name'         => 'season',
				'type'         => 'text',
				'instructions' => 'When this service type runs, as the printed map says it, such as "All year" or "Summer only".',
			],
			[
				'key'           => 'field_pt_service_type_prebooking',
				'label'         => 'Pre-booking',
				'name'          => 'prebooking',
				'type'          => 'select',
				'instructions'  => 'Shown after the season, as "with pre-booking" or "without pre-booking". Leave it not stated when the printed map does not say.',
				'choices'       => [
					''        => 'Not stated',
					'with'    => 'With pre-booking',
					'without' => 'Without pre-booking',
				],
				'default_value' => '',
				'return_format' => 'value',
			],
			[
				'key'          => 'field_pt_service_type_position',
				'label'        => 'Position',
				'name'         => 'position',
				'type'         => 'number',
				'instructions' => 'Order in the operator list. Lower comes first.',
				'step'         => 1,
			],
		],
		'location' => [
			[
				[
					'param'    => 'taxonomy',
					'operator' => '==',
					'value'    => 'category',
				],
			],
		],
		'active'   => true,
	] );
}

/**
 * The values the service types start from, keyed by term slug, in the order
 * Arnór confirmed. Seasons and pre-booking are the printed map's wording
 * where it has one; the rest are left empty ('' is "not stated").
 */
const PT_SERVICE_TYPE_SEEDS = [
	'schedpublic'             => [ 'season' => 'All year', 'prebooking' => 'without', 'position' => 1 ],
	'scheduled-tourist-buses' => [ 'season' => 'Summer only', 'prebooking' => 'with', 'position' => 2 ],
	'passengerferries'        => [ 'season' => 'Summer only', 'prebooking' => '', 'position' => 3 ],
	'scheduledferries'        => [ 'season' => 'All year', 'prebooking' => '', 'position' => 4 ],
	'domesticflights'         => [ 'season' => '', 'prebooking' => '', 'position' => 5 ],
	'kefairporttransfers'     => [ 'season' => '', 'prebooking' => '', 'position' => 6 ],
	'bltransfers'             => [ 'season' => '', 'prebooking' => '', 'position' => 7 ],
	'guided-tours'            => [ 'season' => '', 'prebooking' => '', 'position' => 8 ],
];

/**
 * What the first version of the seeding stored for pre-booking, when it was a
 * yes/no flag ('1' or '0'). A stored value that still matches is unedited.
 */
const PT_SERVICE_TYPE_FLAG_SEEDS = [
	'schedpublic'             => '0',
	'scheduled-tourist-buses' => '1',
	'passengerferries'        => '0',
	'scheduledferries'        => '0',
	'domesticflights'         => '0',
	'kefairporttransfers'     => '0',
	'bltransfers'             => '0',
	'guided-tours'            => '0',
];

const PT_SERVICE_TYPE_FIELD_KEYS = [
	'season'     => 'field_pt_service_type_season',
	'prebooking' => 'field_pt_service_type_prebooking',
	'position'   => 'field_pt_service_type_position',
];

/**
 * Migration: give each existing service type its starting values. Runs once
 * per site, and never overwrites a value that is already stored, so running it
 * again or after an edit changes nothing.
 */
add_action( 'init', 'pt_migrate_service_types', 20 );
function pt_migrate_service_types(): void {
	if ( get_option( 'pt_migration_service_types' ) ) {
		return;
	}

	foreach ( PT_SERVICE_TYPE_SEEDS as $slug => $values ) {
		$term = get_term_by( 'slug', $slug, 'category' );
		if ( ! $term ) {
			continue;
		}
		foreach ( $values as $name => $value ) {
			if ( metadata_exists( 'term', $term->term_id, $name ) ) {
				continue;
			}
			// Stored as ACF stores a term field: the value and its field key.
			update_term_meta( $term->term_id, $name, $value );
			update_term_meta( $term->term_id, '_' . $name, PT_SERVICE_TYPE_FIELD_KEYS[ $name ] );
		}
	}

	update_option( 'pt_migration_service_types', 1, false );
	pt_dataset_flush();
}

/**
 * Migration: pre-booking was a yes/no flag and is now with, without or not
 * stated. Where the first seeding ran, a flag still at its seeded value takes
 * the new seed; a flag someone changed becomes "with" (on) or "without"
 * (off). Values already in the new form are left alone, so this runs safely
 * after the first migration on a new site and more than once.
 */
add_action( 'init', 'pt_migrate_service_type_prebooking', 21 );
function pt_migrate_service_type_prebooking(): void {
	if ( get_option( 'pt_migration_service_type_prebooking' ) ) {
		return;
	}

	$terms = get_terms( [ 'taxonomy' => 'category', 'hide_empty' => false ] );
	foreach ( is_array( $terms ) ? $terms : [] as $term ) {
		$stored = get_term_meta( $term->term_id, 'prebooking', true );
		if ( '1' !== $stored && '0' !== $stored ) {
			continue;
		}
		$seeded = PT_SERVICE_TYPE_FLAG_SEEDS[ $term->slug ] ?? null;
		$value  = $stored === $seeded
			? PT_SERVICE_TYPE_SEEDS[ $term->slug ]['prebooking']
			: ( '1' === $stored ? 'with' : 'without' );
		update_term_meta( $term->term_id, 'prebooking', $value );
	}

	update_option( 'pt_migration_service_type_prebooking', 1, false );
	pt_dataset_flush();
}

// A changed season, pre-booking or position changes the dataset.
foreach ( [ 'added_term_meta', 'updated_term_meta', 'deleted_term_meta' ] as $pt_term_meta_hook ) {
	add_action( $pt_term_meta_hook, function ( $meta_id, $term_id ) {
		$term = get_term( (int) $term_id );
		if ( $term instanceof WP_Term && 'category' === $term->taxonomy ) {
			pt_dataset_flush();
		}
	}, 10, 2 );
}
