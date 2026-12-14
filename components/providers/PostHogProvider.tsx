'use client';

import { useEffect } from 'react';
import type { PostHog } from 'posthog-js';

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key) return;

    let mounted = true;
    let client: PostHog | undefined;
    void import('posthog-js')
      .then(({ PostHog }) => {
        if (!mounted) return;
        client = new PostHog();
        client.init(key, {
          api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
          // Include client-side service visits and preselected /contact?service=… journeys.
          capture_pageview: 'history_change',
        });
      })
      .catch(() => {
        // Analytics is optional, including when a content blocker refuses the chunk.
      });
    return () => {
      mounted = false;
      void client?.shutdown();
    };
  }, []);

  return <>{children}</>;
}
