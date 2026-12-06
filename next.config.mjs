import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    // Keep shared filter links working with complete, statically rendered results.
    return {
      beforeFiles: ['electrical', 'software', 'web', 'iot'].map((category) => ({
        source: '/projects',
        has: [{ type: 'query', key: 'category', value: category }],
        destination: `/projects/filter/${category}`,
      })),
    };
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'oakcodeandtechsolutions.com' }],
        destination: 'https://www.oakcodeandtechsolutions.com/:path*',
        permanent: true,
      },
      {
        source: '/projects/wired-home',
        destination: '/#explore',
        permanent: true,
      },
      {
        source: '/services/emergency-electrician-melbourne',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/24-hour-electrician-melbourne',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/website-development-melbourne',
        destination: '/services/web-developer-melbourne',
        permanent: true,
      },
      {
        source: '/services/custom-web-development-melbourne',
        destination: '/services/web-developer-melbourne',
        permanent: true,
      },
      {
        source: '/services/app-developer-melbourne',
        destination: '/services/app-development-melbourne',
        permanent: true,
      },
      {
        source: '/services/software-developer-melbourne',
        destination: '/services/app-development-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-craigieburn',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-caroline-springs',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-port-melbourne',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-essendon',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-st-kilda',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-glenroy',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-glen-waverley',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-south-melbourne',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/electrician-western-suburbs',
        destination: '/services/electrician-melbourne',
        permanent: true,
      },
      {
        source: '/services/embedded-systems-melbourne',
        destination: '/services/iot-solutions-melbourne',
        permanent: true,
      },
    ];
  },
  async headers() {
    const csp =
      "default-src 'self' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: blob:; style-src 'self' 'unsafe-inline' https:; img-src 'self' https: data: blob:; font-src 'self' data: https:; connect-src 'self' https: blob:; worker-src 'self' blob:;";
    const production = process.env.NODE_ENV === 'production';
    const rules = [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Content-Security-Policy',
            value: production ? `upgrade-insecure-requests; ${csp}` : csp,
          },
        ],
      },
    ];
    // WebKit upgrades even same-origin HTTP assets with this directive. The preview
    // exception applies only to loopback requests, even if this build is deployed.
    if (production && process.env.PORTFOLIO_HTTP_PREVIEW === '1') {
      rules.push({
        source: '/(.*)',
        has: [
          {
            type: 'header',
            key: 'host',
            value: '(?:localhost|127\\.0\\.0\\.1|\\[::1\\])(?::[0-9]+)?',
          },
        ],
        headers: [{ key: 'Content-Security-Policy', value: csp }],
      });
    }
    return rules;
  },
};

export default nextConfig;
