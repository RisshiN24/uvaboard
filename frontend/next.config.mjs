// The browser calls /api/*; Next.js forwards those requests to the FastAPI server.
// Same origin for the browser, so the backend needs no CORS setup.
// API_URL is read when the server starts (`next dev`) or when the app is built (`next build`).
const API_URL = (process.env.API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
  },
};

export default nextConfig;
