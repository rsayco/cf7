/// <reference types="vite/client" />

declare global {
	interface Window {
		wpCf7DesignerConfig?: {
			ajaxUrl: string;
			nonce: string;
			isAdmin: number;
			pluginUrl: string;
		};
	}
}

export {};
