import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ArrowUpRight, Github, MapPin } from 'lucide-react';
import Link from 'next/link';
import Script from 'next/script';
import { PageHero } from '@/components/ui/page-hero';
import { ContactEnquiryForm } from '@/components/ui/contact-form';
import { canDeliverEnquiries } from '@/lib/contact-form';
import { contactInfo } from '@/lib/data';
import { generateSeoMetadata } from '@/components/seo/Seo';
import { BASE_URL } from '@/lib/site';

export const metadata: Metadata = generateSeoMetadata({
  title: 'Contact | Licensed Electrician & Web Developer Melbourne',
  description:
    'Contact OakCodeAndTechSolutions for residential, commercial, or industrial electrical work, or web development in Melbourne. Free quotes via the contact form.',
  canonical: `${BASE_URL}/contact`,
});

const contactSchema = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: 'Contact OakCodeAndTechSolutions',
  description: 'Contact page for electrical and web development services in Melbourne',
  url: `${BASE_URL}/contact`,
  mainEntity: { '@id': `${BASE_URL}/#organization` },
};

export default function ContactPage() {
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  return (
    <>
      {siteKey && canDeliverEnquiries() && (
        <Script src={`https://www.google.com/recaptcha/api.js?render=${siteKey}`} />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }}
      />
      <PageHero
        title="Get in touch"
        description="Tell me what you need help with and I’ll reply with the next steps."
      />
      <section className="py-7 sm:py-12 lg:py-16">
        <div className="container grid max-w-6xl items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-8">
          <div
            id="enquiry"
            className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-7 lg:p-8"
          >
            <Suspense
              fallback={
                <>
                  <p
                    role="status"
                    className="min-h-80 text-muted-foreground [@media(scripting:none)]:hidden"
                  >
                    Loading enquiry form…
                  </p>
                  <noscript>Enable JavaScript to use the enquiry form.</noscript>
                </>
              }
            >
              <ContactEnquiryForm />
            </Suspense>
          </div>
          <aside
            aria-labelledby="contact-expectations"
            className="rounded-2xl border border-border bg-surface-1 p-4 sm:p-6"
          >
            <h2 id="contact-expectations" className="font-display text-lg font-semibold">
              What happens next
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              I usually reply within 24 to 48 hours. I’ll arrange how to share photos or documents
              if needed. This form isn’t monitored continuously or for emergencies.
            </p>
            <p className="mt-4 flex min-h-11 items-center gap-2 border-t border-border pt-2 text-sm">
              <MapPin size={16} className="shrink-0 text-primary" aria-hidden />
              {contactInfo.location}
            </p>
            <Link
              href={contactInfo.github}
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              <Github size={16} aria-hidden /> See my work on GitHub{' '}
              <ArrowUpRight size={14} aria-hidden />
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
