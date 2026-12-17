/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['unpdf', 'firebase-admin'],
  poweredByHeader: false,
  // Firebase App Hosting provides the web app's public config only while building, so bake it in.
  env: {
    FIREBASE_WEBAPP_CONFIG: process.env.FIREBASE_WEBAPP_CONFIG ?? '',
  },
};
export default nextConfig;
