export interface NavLink {
  href: string;
  label: string;
}

export const mainNav: NavLink[] = [
  { href: '/#explore', label: 'Explore' },
  { href: '/projects', label: 'Work' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export const companyLinks: NavLink[] = [
  { href: '/services', label: 'Services' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/publications', label: 'Publications' },
  { href: '/blog', label: 'Blog' },
];

export const featuredElectricalLinks: NavLink[] = [
  { href: '/services/electrician-melbourne', label: 'Licensed Electrician' },
  { href: '/services/electrician-melbourne-cbd', label: 'CBD & Apartments' },
];

export const featuredWebDevLinks: NavLink[] = [
  { href: '/services/web-developer-melbourne', label: 'Web Developer' },
  { href: '/services/iot-solutions-melbourne', label: 'IoT' },
  { href: '/services/app-development-melbourne', label: 'Apps' },
];
