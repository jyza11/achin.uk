import type { Handle } from '@sveltejs/kit';

// Keep in sync with netlify.toml's static /* security headers.
// Netlify adds HSTS to function responses itself.
const headers = {
	'X-Frame-Options': 'DENY',
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
	'Cross-Origin-Opener-Policy': 'same-origin',
	'Content-Security-Policy':
		"frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests"
};

export const securityHeaders: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	// Clone before adding headers: redirects or fetched responses can have immutable headers.
	const secured = new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers: response.headers
	});
	for (const [name, value] of Object.entries(headers)) {
		if (!secured.headers.has(name)) secured.headers.set(name, value);
	}
	if (
		(event.url.pathname === '/admin' || event.url.pathname.startsWith('/admin/')) &&
		!secured.headers.has('X-Robots-Tag')
	) {
		secured.headers.set('X-Robots-Tag', 'noindex, nofollow');
	}
	return secured;
};
