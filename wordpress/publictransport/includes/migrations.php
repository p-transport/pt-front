<?php
/**
 * What the one-off migrations share: claiming a run, and storing a field
 * value the way ACF stores it.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Claims a migration's one run on this site, before it does any work. The
 * option is added only when it does not exist yet, so of two first requests
 * that arrive together only one gets true and runs the migration. A run that
 * stops partway is not repeated: each migration still checks the site before
 * every change, so running one again by deleting its option is safe.
 */
function pt_migration_claim( string $option ): bool {
	return add_option( $option, 1, '', false );
}

/**
 * Stores a field value as ACF stores it: the value under the field's name and
 * the field's key under the name with a leading underscore.
 *
 * @param string $meta_type 'post' or 'term'.
 */
function pt_store_acf_meta( string $meta_type, int $object_id, string $name, $value, string $field_key ): void {
	update_metadata( $meta_type, $object_id, $name, $value );
	update_metadata( $meta_type, $object_id, '_' . $name, $field_key );
}
