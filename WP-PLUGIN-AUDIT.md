# WordPress Plugin Architectural Audit
## Contact Form 7 Interactive Designer

This document outlines the architectural audit and comprehensive plan for converting the current React/TypeScript Contact Form 7 Interactive Builder & Designer into a production-ready WordPress plugin.

---

## 1. Directory Structure Mapping

To turn this repository into a standard WordPress plugin, the files are structured to fit WordPress conventions. The newly created `contact-form-7-designer.php` serves as the primary entry point. Below is the mapping from the dev workspace to a standard ZIP package:

```text
contact-form-7-interactive-designer/      <-- Main plugin folder name
├── contact-form-7-designer.php           <-- Main WordPress plugin file (created)
├── readme.txt                             <-- Standard WP Plugin directory readme metadata (exists)
├── license.txt                            <-- GPLv2 License text (exists)
├── dist/                                  <-- Compiled static asset directory
│   └── assets/
│       ├── index-[hash].js                <-- React compiled application
│       └── index-[hash].css               <-- Tailwind CSS output
└── src/                                   <-- Source code (not strictly needed in production, but kept for open-source)
```

---

## 2. Asset Compilation & WordPress Enqueuing

### The Challenge
Vite outputs hashed bundle names in production (e.g., `index-CcPaqLaY.js`). Standard WordPress plugin enqueuing expects static filenames or dynamic discovery.

### The Solution (Implemented in `contact-form-7-designer.php`)
1. **Dynamic Scanning (Production)**: The PHP wrapper scans `dist/assets/` using the native PHP `glob()` function to automatically detect whatever JS/CSS hash Vite generates during the `npm run build` step:
   ```php
   $js_files = glob( $dist_dir . '*.js' );
   if ( ! empty( $js_files ) ) {
       $js_url = $dist_url . basename( $js_files[0] );
   }
   ```
2. **Vite Development Live Proxy**: If you are coding locally in development mode and have your local Vite server running, the PHP wrapper automatically detects port `3000` and live-injects your TypeScript files from `http://localhost:3000/src/main.tsx` with hot reloading enabled.
3. **Module Type Integration**: React 18 / Vite requires modern ES module rendering. The PHP plugin filters `script_loader_tag` to automatically append `type="module"` tags to the script output.

---

## 3. Data Persistence Migration (Local Storage ➜ WordPress DB)

Currently, the application manages the forms lists and submission inbox using a local state engine synced to `localStorage`. To make it fully functional in WordPress, the state handlers must be bridged to the WordPress SQL database.

### 1. WordPress Custom Post Types (CPT)
Instead of custom database tables, map the forms to the native Contact Form 7 custom post type, which is `wpcf7_contact_form` (from the main CF7 plugin).
* **Form Title**: Saved as `post_title` in `wp_posts`.
* **Form Body Layout**: Saved as `post_content` in `wp_posts`.
* **Mail Configuration**: Saved as post meta `_mail` inside `wp_postmeta`.
* **Validation Messages**: Saved as post meta `_messages`.
* **Additional Settings & Rules**: Saved as post meta `_additional_settings`.

### 2. WordPress Options Table (For Simple Submissions Logs)
To keep submissions in the WordPress DB:
* Create a custom database table on plugin activation or store them as a Custom Post Type `cf7_submission` for streamlined query support.

---

## 4. Bridge Configuration (React ➜ WordPress AJAX / REST API)

In the current code, forms are loaded from `/src/data/defaultForms.ts`. To make the React application query WordPress live, we localise global configurations from PHP and replace static loads with REST queries.

### 1. The Global Config Object
The PHP plugin injects a global JavaScript object called `window.wpCf7DesignerConfig`. You can access this inside `src/` to configure endpoints:
```typescript
declare global {
  interface Window {
    wpCf7DesignerConfig?: {
      ajaxUrl: string;
      nonce: string;
      isAdmin: number;
      pluginUrl: string;
    }
  }
}
```

### 2. API Call Adaptation
Instead of updating standard React states locally, make `POST` or `GET` requests to the WordPress REST API or WordPress AJAX endpoints:

```typescript
// Example dynamic save handler
export async function saveFormToWordPress(form: ContactForm) {
  const config = window.wpCf7DesignerConfig;
  if (!config) {
    // Fallback to local storage if running in standalone preview
    localStorage.setItem('forms', JSON.stringify(updatedForms));
    return;
  }

  const formData = new FormData();
  formData.append('action', 'cf7_save_form');
  formData.append('security', config.nonce);
  formData.append('form', JSON.stringify(form));

  const response = await fetch(config.ajaxUrl, {
    method: 'POST',
    body: formData
  });
  return response.json();
}
```

---

## 5. Security & Sanitization Audit

When integrating into the WordPress ecosystem, several security measures must be verified and upheld:

1. **Nonce Verification (CSRF Protection)**:
   Every AJAX or REST API request from the React frontend must pass the `X-WP-Nonce` header or standard nonce POST fields. The PHP backend verifies this using `check_ajax_referer()` or REST permission callbacks.
2. **User Authorization & Capabilities**:
   Ensure only administrative or authorized users can access or save templates. Protect PHP methods with `current_user_can('manage_options')`.
3. **Data Sanitization**:
   Before updating any WordPress database values, apply appropriate sanitization:
   * Form shortcodes/markup: `wp_kses_post()` or `sanitize_textarea_field()`.
   * Form titles: `sanitize_text_field()`.
   * Headers/Subjects: `sanitize_text_field()`.
4. **Output Escaping**:
   When printing variables in PHP, ensure correct escaping:
   * `esc_url()` for stylesheet and script links.
   * `esc_html()` for user-facing outputs.
   * `esc_attr()` for attributes.

---

## 6. WordPress Distribution Checklist

To package your plugin for distribution:
1. Run `npm run build` to generate the production-ready CSS and JS bundles.
2. Zip the entire repository directory (excluding `node_modules`, `bun.lock`, `.git`, `.env`, and caches).
3. Log into any WordPress instance, go to **Plugins > Add New > Upload Plugin**, choose the ZIP file, and activate! It will automatically create the menu item **CF7 Designer** with the visual interface fully operational.
