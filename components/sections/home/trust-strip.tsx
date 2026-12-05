import { Shield, MapPin, Award } from 'lucide-react';
import { ELECTRICAL_CREDENTIALS } from '@/lib/site';

const items = [
  {
    icon: Award,
    title: 'Electrical credentials',
    description: ELECTRICAL_CREDENTIALS,
  },
  {
    icon: MapPin,
    title: 'Melbourne based',
    description:
      'Electrical work across metropolitan Melbourne, with remote support for web projects.',
  },
  {
    icon: Shield,
    title: 'Work directly with me',
    description:
      'Discuss the scope, ask questions and review progress with the person doing the work.',
  },
];

export default function TrustStrip() {
  return (
    <section className="border-y border-border bg-surface-1 py-6 sm:py-9" aria-label="Credentials">
      <div className="container">
        <ul className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
          {items.map((item) => (
            <li
              key={item.title}
              className="flex items-start gap-3 py-3 md:px-5 md:first:pl-0 md:last:pr-0"
            >
              <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <div>
                <p className="font-semibold leading-tight text-foreground">{item.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
