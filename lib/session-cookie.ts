// Shared by the middleware (edge) and the server. Hosting platforms built on Google's CDN
// only pass through a cookie named __session, so that's the name we use.
export const SESSION_COOKIE = '__session';
export const SESSION_DAYS = 14;
