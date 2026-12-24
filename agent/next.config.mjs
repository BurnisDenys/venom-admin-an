/** @type {import('next').NextConfig} */
const nextConfig = {
  // Анімації/чат працюють імперативно через DOM (lib/landing.js),
  // тому подвійний запуск ефектів у StrictMode вимкнено.
  reactStrictMode: false,
};
export default nextConfig;
