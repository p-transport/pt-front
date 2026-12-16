<?php
/**
 * Service types are the category terms operators are filed under. Each one
 * carries a season text, a pre-booking flag and a position in the operator
 * list, edited on the category's screen in WordPress.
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
				'key'          => 'field_pt_service_type_prebooking',
				'label'        => 'Pre-booking',
				'name'         => 'prebooking',
				'type'         => 'true_false',
				'message'      => 'Travellers must book ahead',
				'ui'           => 1,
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
 * The values the service types start from, keyed by term slug, in the draft
 * order of the printed map. Seasons are the printed map's wording where it has
 * one; the rest are left empty for the editor.
 */
const PT_SERVICE_TYPE_SEEDS = [
	'schedpublic'             => [ 'season' => 'All year', 'prebooking' => false, 'position' => 1 ],
	'scheduled-tourist-buses' => [ 'season' => 'Summer only', 'prebooking' => true, 'position' => 2 ],
	'passengerferries'        => [ 'season' => 'Summer only', 'prebooking' => false, 'position' => 3 ],
	'scheduledferries'        => [ 'season' => 'All year', 'prebooking' => false, 'position' => 4 ],
	'domesticflights'         => [ 'season' => '', 'prebooking' => false, 'position' => 5 ],
	'kefairporttransfers'     => [ 'season' => '', 'prebooking' => false, 'position' => 6 ],
	'bltransfers'             => [ 'season' => '', 'prebooking' => false, 'position' => 7 ],
	'guided-tours'            => [ 'season' => '', 'prebooking' => false, 'position' => 8 ],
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
			update_term_meta( $term->term_id, $name, is_bool( $value ) ? (int) $value : $value );
			update_term_meta( $term->term_id, '_' . $name, PT_SERVICE_TYPE_FIELD_KEYS[ $name ] );
		}
	}

	update_option( 'pt_migration_service_types', 1, false );
	pt_dataset_flush();
}

// A changed season, flag or position changes the dataset.
foreach ( [ 'added_term_meta', 'updated_term_meta', 'deleted_term_meta' ] as $pt_term_meta_hook ) {
	add_action( $pt_term_meta_hook, function ( $meta_id, $term_id ) {
		$term = get_term( (int) $term_id );
		if ( $term instanceof WP_Term && 'category' === $term->taxonomy ) {
			pt_dataset_flush();
		}
	}, 10, 2 );
}
