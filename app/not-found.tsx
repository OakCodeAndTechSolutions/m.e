import Link from 'next/link';
import { Button } from '@/components/ui/button';
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="min-h-[60vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-lg text-center space-y-6">
          <p className="text-sm font-medium text-primary">404</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-primary">
            Page not found
          </h1>
          <p className="text-muted-foreground">
            This page may have moved, or the link may be incorrect. Head back to the homepage,
            browse the services or get in touch.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild>
              <Link href="/">Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/services">All services</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/contact">Contact</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
