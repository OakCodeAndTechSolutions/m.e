import { describe, expect, it, vi } from 'vitest';
import {
  contactHref,
  contactMessage,
  emptyContactFormData,
  getRecaptchaToken,
  mapSubmissionError,
  submitContactForm,
  validateContactStep,
} from './contact-form';
import { getPricingOffer, packageSections, servicePricingHref } from './pricing-data';

describe('contact form validation', () => {
  it('validates only the active step while details are incomplete', () => {
    const data = { ...emptyContactFormData, project_type: 'electrical' };
    expect(validateContactStep(data, 0)).toBeNull();
    expect(validateContactStep(data, 1)).toBe('Name is required');
    expect(validateContactStep({ ...data, name: 'Ricky' }, 1)).toBe('Email is required');
  });

  it('accepts pasted email whitespace but rejects malformed addresses', () => {
    const data = { ...emptyContactFormData, name: 'Ricky', email: ' hello@example.com ' };
    expect(validateContactStep(data, 1)).toBeNull();
    expect(validateContactStep({ ...data, email: 'hello @example.com' }, 1)).toBe(
      'Please enter a valid email'
    );
  });

  it('does not count padding as message content', () => {
    expect(validateContactStep({ ...emptyContactFormData, message: '     short     ' }, 2)).toBe(
      'Message must be at least 10 characters'
    );
    expect(
      validateContactStep({ ...emptyContactFormData, message: 'Please call about my job.' }, 2)
    ).toBeNull();
  });

  it('explains failed delivery when spam protection is unavailable', () => {
    expect(mapSubmissionError(new Error('reCAPTCHA site key is not configured'))).toContain(
      'has not been sent'
    );
    expect(mapSubmissionError(new Error('reCAPTCHA script failed to load'))).toContain(
      'has not been sent'
    );
  });
});

describe('enquiry verification', () => {
  it.each(['script', 'ready', 'execute'])(
    'releases a stalled %s and permits a retry',
    async (stage) => {
      vi.useFakeTimers();
      let delayedReady: (() => void) | undefined;
      const execute = vi.fn(() => new Promise<string>(() => {}));
      const ready = (callback: () => void) => {
        if (stage === 'ready') delayedReady = callback;
        else callback();
      };
      vi.stubGlobal('window', stage === 'script' ? {} : { grecaptcha: { ready, execute } });
      try {
        const pending = expect(getRecaptchaToken('test')).rejects.toThrow('timed out');
        await vi.advanceTimersByTimeAsync(10_000);
        await pending;
        delayedReady?.();
        await Promise.resolve();
        expect(execute).toHaveBeenCalledTimes(stage === 'execute' ? 1 : 0);
        vi.stubGlobal('window', {
          grecaptcha: { ready: (cb: () => void) => cb(), execute: async () => 'fresh' },
        });
        await expect(getRecaptchaToken('test')).resolves.toBe('fresh');
        expect(vi.getTimerCount()).toBe(0);
      } finally {
        vi.unstubAllGlobals();
        vi.useRealTimers();
      }
    }
  );
});

describe('pricing enquiries', () => {
  it('retains service context for shared hourly rates and keeps existing section links', () => {
    expect(servicePricingHref('website', 'web-developer-melbourne')).toBe(
      '/pricing?service=website#custom-development'
    );
    expect(servicePricingHref('website', 'wordpress-developer-melbourne')).toBe(
      '/pricing#wordpress'
    );
    expect(servicePricingHref('custom_app', 'app-development-melbourne')).toBe(
      '/pricing#custom-development'
    );
    expect(servicePricingHref('electrical', 'electrician-melbourne')).toBe('/pricing#electrical');
    expect(contactHref('website')).toBe('/contact?service=website');
  });

  it('resolves all advertised tiers and the custom quote for each supported service', () => {
    for (const { services, tiers, callout } of packageSections) {
      for (const offer of [...tiers, ...(callout ? [callout] : [])]) {
        for (const service of services) {
          const params = new URL(contactHref(service, offer.id), 'https://example.com')
            .searchParams;
          expect(getPricingOffer(params.get('offer'), params.get('service')!)).toBe(offer);
        }
      }
    }
  });

  it('drops incompatible or unknown offers and preserves plain enquiries', () => {
    const data = {
      ...emptyContactFormData,
      project_type: 'electrical',
      message: 'Please send a quote.',
    };
    expect(getPricingOffer('wordpress-business', 'custom_app')).toBeUndefined();
    expect(contactMessage({ ...data, offerId: 'wordpress-business' })).toBe(contactMessage(data));
    expect(contactMessage({ ...data, offerId: 'some unknown price' })).toBe(contactMessage(data));
  });

  it('detects missing email settings before requesting a reCAPTCHA token', async () => {
    vi.stubEnv('NEXT_PUBLIC_RECAPTCHA_SITE_KEY', 'test');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_SERVICE_ID', 'service');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID', 'template');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY', '');
    try {
      await expect(submitContactForm(emptyContactFormData)).rejects.toThrow(
        'Email service is not configured'
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('includes the selected rate and its service in the existing email template', async () => {
    const send = vi.fn().mockResolvedValue({});
    vi.doMock('@emailjs/browser', () => ({ send }));
    vi.stubEnv('NEXT_PUBLIC_RECAPTCHA_SITE_KEY', 'test');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_SERVICE_ID', 'service');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID', 'template');
    vi.stubEnv('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY', 'key');
    vi.stubGlobal('window', {
      grecaptcha: { ready: (cb: () => void) => cb(), execute: async () => 'test' },
    });
    try {
      await submitContactForm({
        ...emptyContactFormData,
        project_type: 'website',
        offerId: 'development-small',
        message: 'Please update my website.',
      });
      expect(send.mock.calls[0][2]).toMatchObject({
        project_type: 'website',
        message:
          '[Urgency: normal]\n[Selected offer: Small Project · $120 AUD per hour]\n\nPlease update my website.',
      });
    } finally {
      vi.doUnmock('@emailjs/browser');
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
