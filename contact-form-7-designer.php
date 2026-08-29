<?php
/**
 * Plugin Name: Contact Form 7 Interactive Builder & Designer
 * Plugin URI:  https://contactform7.com/
 * Description: Interactive Contact Form 7 editor, form builder, shortcode generator, live form tester, and conditional fields designer. Built with React and Tailwind CSS.
 * Version:     1.0.0
 * Author:      Interactive Builder Team
 * License:     GPLv2 or later
 * Text Domain: cf7-interactive-designer
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

if ( ! function_exists( 'add_action' ) ) {
	require_once __DIR__ . '/wordpress-stubs.php';
}

/**
 * Main Plugin Class.
 */
class CF7_Interactive_Designer {

	/**
	 * Option key for persisted forms.
	 */
	const FORMS_OPTION_KEY = 'cf7_designer_forms_v1';

	/**
	 * Unique instance of the class.
	 */
	private static $instance = null;

	/**
	 * Get the class instance.
	 */
	public static function get_instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Constructor.
	 */
	private function __construct() {
		// Enqueue scripts and styles
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_assets' ) );
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_assets' ) );

		// Add Admin Menu Page
		add_action( 'admin_menu', array( $this, 'add_admin_menu_page' ) );

		// Register Shortcode
		add_shortcode( 'cf7_interactive_designer', array( $this, 'render_shortcode' ) );

		// Register AJAX/REST API endpoint simulation bridges if needed
		add_action( 'wp_ajax_cf7_save_form', array( $this, 'ajax_save_form' ) );
		add_action( 'wp_ajax_cf7_load_forms', array( $this, 'ajax_load_forms' ) );
		add_action( 'wp_ajax_cf7_delete_form', array( $this, 'ajax_delete_form' ) );
	}

	/**
	 * Detect if Vite dev server is active (useful for local development).
	 */
	private function is_dev_mode() {
		// Only enable development mode if explicitly defined or requested via query parameter
		if ( defined( 'CF7_DESIGNER_DEV' ) && CF7_DESIGNER_DEV ) {
			return true;
		}
		if ( isset( $_GET['cf7_designer_dev'] ) && '1' === $_GET['cf7_designer_dev'] ) {
			return true;
		}
		return false;
	}

	/**
	 * Automatically locate compiled assets inside the dist/assets directory.
	 */
	private function get_compiled_assets() {
		$assets = array(
			'js'  => '',
			'css' => '',
		);

		$dist_dir = plugin_dir_path( __FILE__ ) . 'dist/assets/';
		$dist_url = plugin_dir_url( __FILE__ ) . 'dist/assets/';

		if ( is_dir( $dist_dir ) ) {
			// Find JS file
			$js_files = glob( $dist_dir . '*.js' );
			if ( ! empty( $js_files ) ) {
				$assets['js'] = $dist_url . basename( $js_files[0] );
			}

			// Find CSS file
			$css_files = glob( $dist_dir . '*.css' );
			if ( ! empty( $css_files ) ) {
				$assets['css'] = $dist_url . basename( $css_files[0] );
			}
		}

		return $assets;
	}

	/**
	 * Enqueue scripts and stylesheets.
	 */
	public function enqueue_assets( $hook = '' ) {
		// Only enqueue on our specific admin page, or when shortcode is active
		$is_admin_page = ( 'toplevel_page_cf7-interactive-designer' === $hook ) || ( is_admin() && isset( $_GET['page'] ) && 'cf7-interactive-designer' === $_GET['page'] );
		$is_frontend_with_shortcode = false;
		$post = null;

		if ( ! is_admin() && is_singular() ) {
			$post = get_post();
			if ( $post && isset( $post->post_content ) ) {
				$is_frontend_with_shortcode = has_shortcode( $post->post_content, 'cf7_interactive_designer' );
			}
		}

		if ( ! $is_admin_page && ! $is_frontend_with_shortcode ) {
			return;
		}

		$config = array(
			'ajaxUrl'   => admin_url( 'admin-ajax.php' ),
			'nonce'     => wp_create_nonce( 'cf7_designer_nonce' ),
			'isAdmin'   => is_admin() ? 1 : 0,
			'pluginUrl' => plugin_dir_url( __FILE__ ),
		);

		if ( $this->is_dev_mode() ) {
			// Local Development Server (Vite)
			wp_enqueue_script(
				'cf7-designer-vite-client',
				'http://localhost:3000/@vite/client',
				array(),
				null,
				true
			);

			wp_enqueue_script(
				'cf7-designer-app',
				'http://localhost:3000/src/main.tsx',
				array( 'cf7-designer-vite-client' ),
				null,
				true
			);

			// Inject module script type header for modern ES modules
			add_filter( 'script_loader_tag', array( $this, 'set_script_type_module' ), 10, 3 );
		} else {
			// Production Compiled Assets
			$compiled = $this->get_compiled_assets();

			if ( ! empty( $compiled['css'] ) ) {
				wp_enqueue_style(
					'cf7-interactive-designer-style',
					$compiled['css'],
					array(),
					'1.0.0'
				);
			}

			if ( ! empty( $compiled['js'] ) ) {
				wp_enqueue_script(
					'cf7-interactive-designer-script',
					$compiled['js'],
					array(),
					'1.0.0',
					true
				);

				// Inject module script type header
				add_filter( 'script_loader_tag', array( $this, 'set_script_type_module' ), 10, 3 );
			}
		}

		// Inject configuration context to the global window space
		$script_handle = $this->is_dev_mode() ? 'cf7-designer-app' : 'cf7-interactive-designer-script';
		if ( wp_script_is( $script_handle, 'enqueued' ) ) {
			wp_localize_script(
				$script_handle,
				'wpCf7DesignerConfig',
				$config
			);
		}
	}

	/**
	 * Build default messages object.
	 */
	private function get_default_messages() {
		return array(
			'mailSentOk'         => 'Thank you for your message. It has been sent.',
			'mailSentNg'         => 'There was an error trying to send your message. Please try again later.',
			'validationError'    => 'One or more fields have an error. Please check and try again.',
			'spamDetected'       => 'There was an error trying to send your message. Please try again later.',
			'acceptanceMissing'  => 'You must accept the terms and conditions before sending your message.',
			'invalidRequired'    => 'The field is required.',
			'invalidTooLong'     => 'The field is too long.',
			'invalidTooShort'    => 'The field is too short.',
			'dateTooEarly'       => 'The date is before the earliest date allowed.',
			'dateTooLate'        => 'The date is after the latest date allowed.',
			'uploadFailed'       => 'There was an unknown error uploading the file.',
			'uploadFileTypeError' => 'You are not allowed to upload files of this type.',
			'uploadFileTooLarge' => 'The uploaded file is too large.',
			'quizAnswerWrong'    => 'The answer to the quiz is incorrect.',
			'numberTooSmall'     => 'The number is smaller than the minimum allowed.',
			'numberTooLarge'     => 'The number is larger than the maximum allowed.',
		);
	}

	/**
	 * Build default mail config.
	 */
	private function get_default_mail() {
		return array(
			'active'            => true,
			'recipient'         => 'admin@example.com',
			'sender'            => 'wordpress@example.com',
			'subject'           => 'Contact Form 7: "[your-subject]"',
			'additionalHeaders' => 'Reply-To: [your-email]',
			'body'              => "From: [your-name] <[your-email]>\nSubject: [your-subject]\n\nMessage Body:\n[your-message]\n\n--\nSent from Contact Form 7",
			'attachments'       => '',
			'useHtml'           => false,
			'excludeBlank'      => true,
		);
	}

	/**
	 * Sanitize nested mail config array.
	 */
	private function sanitize_mail_config( $mail ) {
		$default = $this->get_default_mail();
		if ( ! is_array( $mail ) ) {
			return $default;
		}

		return array(
			'active'            => ! empty( $mail['active'] ),
			'recipient'         => isset( $mail['recipient'] ) ? sanitize_text_field( $mail['recipient'] ) : $default['recipient'],
			'sender'            => isset( $mail['sender'] ) ? sanitize_text_field( $mail['sender'] ) : $default['sender'],
			'subject'           => isset( $mail['subject'] ) ? sanitize_text_field( $mail['subject'] ) : $default['subject'],
			'additionalHeaders' => isset( $mail['additionalHeaders'] ) ? sanitize_textarea_field( $mail['additionalHeaders'] ) : '',
			'body'              => isset( $mail['body'] ) ? sanitize_textarea_field( $mail['body'] ) : '',
			'attachments'       => isset( $mail['attachments'] ) ? sanitize_text_field( $mail['attachments'] ) : '',
			'useHtml'           => ! empty( $mail['useHtml'] ),
			'excludeBlank'      => ! empty( $mail['excludeBlank'] ),
		);
	}

	/**
	 * Sanitize messages array.
	 */
	private function sanitize_messages( $messages ) {
		$default = $this->get_default_messages();
		if ( ! is_array( $messages ) ) {
			return $default;
		}

		$sanitized = array();
		foreach ( $default as $key => $value ) {
			$sanitized[ $key ] = isset( $messages[ $key ] ) ? sanitize_textarea_field( $messages[ $key ] ) : $value;
		}

		return $sanitized;
	}

	/**
	 * Normalize and sanitize one form payload.
	 */
	private function sanitize_form_payload( $form_data ) {
		if ( ! is_array( $form_data ) ) {
			return null;
		}

		$id = isset( $form_data['id'] ) ? sanitize_text_field( $form_data['id'] ) : '';
		if ( '' === $id ) {
			$id = 'cf7-' . wp_generate_uuid4();
		}

		$shortcode_id = isset( $form_data['shortcodeId'] ) ? preg_replace( '/[^0-9]/', '', (string) $form_data['shortcodeId'] ) : '';
		if ( '' === $shortcode_id ) {
			$shortcode_id = (string) wp_rand( 100, 999 );
		}

		$status = isset( $form_data['status'] ) && 'draft' === $form_data['status'] ? 'draft' : 'published';

		return array(
			'id'                 => $id,
			'title'              => isset( $form_data['title'] ) ? sanitize_text_field( $form_data['title'] ) : 'Untitled Form',
			'slug'               => isset( $form_data['slug'] ) ? sanitize_title( $form_data['slug'] ) : sanitize_title( isset( $form_data['title'] ) ? $form_data['title'] : 'untitled-form' ),
			'shortcodeId'        => $shortcode_id,
			'status'             => $status,
			'updatedAt'          => current_time( 'Y-m-d H:i' ),
			'formContent'        => isset( $form_data['formContent'] ) ? wp_kses_post( $form_data['formContent'] ) : '',
			'mail'               => $this->sanitize_mail_config( isset( $form_data['mail'] ) ? $form_data['mail'] : array() ),
			'mail2'              => isset( $form_data['mail2'] ) ? $this->sanitize_mail_config( $form_data['mail2'] ) : null,
			'messages'           => $this->sanitize_messages( isset( $form_data['messages'] ) ? $form_data['messages'] : array() ),
			'additionalSettings' => isset( $form_data['additionalSettings'] ) ? sanitize_textarea_field( $form_data['additionalSettings'] ) : '',
		);
	}

	/**
	 * Retrieve all persisted forms.
	 */
	private function get_stored_forms() {
		$forms = get_option( self::FORMS_OPTION_KEY, array() );
		return is_array( $forms ) ? $forms : array();
	}

	/**
	 * Add "module" script type to support Vite ES Modules in WordPress.
	 */
	public function set_script_type_module( $tag, $handle, $src ) {
		if ( in_array( $handle, array( 'cf7-designer-app', 'cf7-interactive-designer-script', 'cf7-designer-vite-client' ), true ) ) {
			return '<script type="module" src="' . esc_url( $src ) . '" id="' . esc_attr( $handle ) . '-js"></script>';
		}
		return $tag;
	}

	/**
	 * Add Sidebar Menu to WordPress Dashboard.
	 */
	public function add_admin_menu_page() {
		add_menu_page(
			__( 'CF7 Interactive Designer', 'cf7-interactive-designer' ),
			__( 'CF7 Designer', 'cf7-interactive-designer' ),
			'manage_options',
			'cf7-interactive-designer',
			array( $this, 'render_admin_page' ),
			'dashicons-feedback',
			58
		);
	}

	/**
	 * Render the primary Admin wrapper.
	 */
	public function render_admin_page() {
		?>
		<div class="wrap" style="margin: 10px 20px 0 2px;">
			<div id="root">
				<div style="padding: 50px; text-align: center; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
					<h2>Loading CF7 Interactive Designer...</h2>
					<p style="color: #64748b;">If this screen takes too long to load, make sure you have run the build command (<code>npm run build</code>) or are running the dev server.</p>
				</div>
			</div>
		</div>
		<?php
	}

	/**
	 * Render Frontend Shortcode.
	 */
	public function render_shortcode( $atts ) {
		ob_start();
		?>
		<div class="cf7-interactive-designer-frontend">
			<div id="root">
				<div style="padding: 20px; text-align: center; font-family: sans-serif;">
					<p>Loading Interactive Form Builder...</p>
				</div>
			</div>
		</div>
		<?php
		return ob_get_clean();
	}

	/**
	 * WordPress AJAX handler to save custom designed forms securely.
	 */
	public function ajax_save_form() {
		check_ajax_referer( 'cf7_designer_nonce', 'security' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied', 'cf7-interactive-designer' ) ) );
		}

		$form_data = isset( $_POST['form'] ) ? json_decode( wp_unslash( $_POST['form'] ), true ) : null;

		if ( ! $form_data ) {
			wp_send_json_error( array( 'message' => __( 'No form data received', 'cf7-interactive-designer' ) ) );
		}

		$sanitized_form = $this->sanitize_form_payload( $form_data );
		if ( null === $sanitized_form ) {
			wp_send_json_error( array( 'message' => __( 'Invalid form payload', 'cf7-interactive-designer' ) ) );
		}

		$forms = $this->get_stored_forms();
		$updated = false;

		foreach ( $forms as $index => $existing_form ) {
			if ( isset( $existing_form['id'] ) && $existing_form['id'] === $sanitized_form['id'] ) {
				$forms[ $index ] = $sanitized_form;
				$updated = true;
				break;
			}
		}

		if ( ! $updated ) {
			array_unshift( $forms, $sanitized_form );
		}

		update_option( self::FORMS_OPTION_KEY, $forms, false );

		wp_send_json_success(
			array(
				'message' => __( 'Form successfully saved to WordPress.', 'cf7-interactive-designer' ),
				'form'    => $sanitized_form,
			)
		);
	}

	/**
	 * WordPress AJAX handler to load contact forms from the database.
	 */
	public function ajax_load_forms() {
		check_ajax_referer( 'cf7_designer_nonce', 'security' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied', 'cf7-interactive-designer' ) ) );
		}

		wp_send_json_success( array( 'forms' => $this->get_stored_forms() ) );
	}

	/**
	 * WordPress AJAX handler to delete one form from stored option.
	 */
	public function ajax_delete_form() {
		check_ajax_referer( 'cf7_designer_nonce', 'security' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Permission denied', 'cf7-interactive-designer' ) ) );
		}

		$form_id = isset( $_POST['id'] ) ? sanitize_text_field( wp_unslash( $_POST['id'] ) ) : '';
		if ( '' === $form_id ) {
			wp_send_json_error( array( 'message' => __( 'Missing form ID', 'cf7-interactive-designer' ) ) );
		}

		$forms = $this->get_stored_forms();
		$filtered = array_values(
			array_filter(
				$forms,
				static function ( $form ) use ( $form_id ) {
					return ! isset( $form['id'] ) || $form['id'] !== $form_id;
				}
			)
		);

		if ( count( $filtered ) === count( $forms ) ) {
			wp_send_json_error( array( 'message' => __( 'Form not found', 'cf7-interactive-designer' ) ) );
		}

		update_option( self::FORMS_OPTION_KEY, $filtered, false );

		wp_send_json_success( array( 'message' => __( 'Form deleted successfully.', 'cf7-interactive-designer' ) ) );
	}
}

// Initialize the plugin.
add_action( 'plugins_loaded', array( 'CF7_Interactive_Designer', 'get_instance' ) );
