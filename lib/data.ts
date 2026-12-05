import type { LucideIcon } from 'lucide-react';
import { Code, Shield, Microchip, Wrench } from 'lucide-react';

export interface Skill {
  title: string;
  icon: LucideIcon;
  description: string;
}

export const skills: Skill[] = [
  {
    title: 'Web Development',
    icon: Code,
    description: 'Vue.js, React, Django, WordPress, Shopify, Tailwind CSS, Node.js, Next.js',
  },
  {
    title: 'Cybersecurity',
    icon: Shield,
    description: 'Website security reviews, access controls, backups and secure development',
  },
  {
    title: 'IoT and Embedded Systems',
    icon: Microchip,
    description: 'Arduino, Raspberry Pi, ESP32, Linux',
  },
  {
    title: 'Electrical',
    icon: Wrench,
    description:
      'Fully qualified A-Grade electrician handling residential, commercial, and industrial projects.',
  },
];

export type HomeServiceCategory = 'electrical' | 'web-dev' | 'app-dev' | 'other';

export interface HomeServiceTeaser {
  title: string;
  description: string;
  slug: string;
  category: HomeServiceCategory;
}

/** Curated home teasers pointing at real /services/[slug] pages. */
export const homeServiceTeasers: HomeServiceTeaser[] = [
  {
    title: 'Electrical Services',
    description:
      'Licensed residential, commercial, and industrial electrical work across Melbourne.',
    slug: 'electrician-melbourne',
    category: 'electrical',
  },
  {
    title: 'Custom Websites',
    description: 'Custom websites with layouts and features built around your business.',
    slug: 'web-developer-melbourne',
    category: 'web-dev',
  },
  {
    title: 'WordPress Development',
    description: 'Custom WordPress themes, plugins, and ongoing site management.',
    slug: 'wordpress-developer-melbourne',
    category: 'web-dev',
  },
  {
    title: 'App Development',
    description: 'Custom web apps and tools for quoting, jobs, and client workflows.',
    slug: 'app-development-melbourne',
    category: 'app-dev',
  },
  {
    title: 'IoT & Hardware',
    description: 'Sensors, Raspberry Pi projects and dashboards for connected devices.',
    slug: 'iot-solutions-melbourne',
    category: 'app-dev',
  },
  {
    title: 'CAD Design',
    description: 'Technical drawings and CAD for electrical and product work.',
    slug: 'cad-design-melbourne',
    category: 'other',
  },
];

export interface ContactInfo {
  email: string;
  location: string;
  github: string;
}

/** Internal recipient for EmailJS only - never render in UI or schema. */
export const contactInfo: ContactInfo = {
  email: 'oakcodeandtechsolutions@gmail.com',
  location: 'Melbourne, Australia',
  github: 'https://github.com/Sleuth420',
};
