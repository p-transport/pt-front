<?php
/**
 * The content types. The keys and settings match the Custom Post Type UI
 * definitions they replace, so the existing posts stay as they are.
 * The API names them after the glossary: markers are places, providers are
 * operators.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const PT_POST_TYPES = [ 'markers', 'routes', 'providers', 'regions', 'ads' ];

/**
 * The labels Custom Post Type UI generated from a plural and singular name.
 */
function pt_post_type_labels( string $plural, string $singular ): array {
	return [
		'name'               => $plural,
		'singular_name'      => $singular,
		'menu_name'          => $plural,
		'all_items'          => "All $plural",
		'add_new_item'       => "Add new $singular",
		'edit_item'          => "Edit $singular",
		'new_item'           => "New $singular",
		'view_item'          => "View $singular",
		'view_items'         => "View $plural",
		'search_items'       => "Search $plural",
		'not_found'          => "No $plural found.",
		'not_found_in_trash' => "No $plural found in trash.",
		'archives'           => "All $plural",
		'name_admin_bar'     => $singular,
	];
}

add_action( 'init', 'pt_register_post_types' );
function pt_register_post_types(): void {
	$common = [
		'public'       => true,
		'show_in_rest' => true,
		'has_archive'  => false,
	];

	register_post_type( 'markers', $common + [
		'label'         => 'Markers',
		'labels'        => pt_post_type_labels( 'Markers', 'Marker' ),
		'menu_position' => 5,
		'menu_icon'     => 'dashicons-location',
		'supports'      => [ 'title', 'acf' ],
	] );

	register_post_type( 'routes', $common + [
		'label'         => 'Routes',
		'labels'        => pt_post_type_labels( 'Routes', 'Route' ),
		'menu_position' => 5,
		'menu_icon'     => 'dashicons-sort',
		'supports'      => [ 'title' ],
	] );

	register_post_type( 'providers', $common + [
		'label'      => 'Providers',
		'labels'     => pt_post_type_labels( 'Providers', 'Provider' ),
		'menu_icon'  => 'dashicons-businessman',
		'supports'   => [ 'title', 'thumbnail' ],
		'taxonomies' => [ 'category' ],
	] );

	register_post_type( 'regions', $common + [
		'label'     => 'Regions',
		'labels'    => pt_post_type_labels( 'Regions', 'Region' ),
		'menu_icon' => 'dashicons-layout',
		'supports'  => [ 'title' ],
	] );
}
