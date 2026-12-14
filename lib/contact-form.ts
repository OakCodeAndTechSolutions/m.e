import { getPricingOffer, offerPrice } from './pricing-data';

export interface ContactFormData {
  name: string;
  email: string;
  message: string;
  project_type: string;
  urgency: string;
  offerId?: string;
}

export const CONTACT_FORM_STEPS = ['Service', 'Your details', 'The job'] as const;
export const MIN_MESSAGE_LENGTH = 10;

export const PROJECT_TYPES = [
  { value: 'electrical', label: 'Electrical work' },
  { value: 'website', label: 'Website' },
  { value: 'custom_app', label: 'Custom app' },
  { value: 'embedded', label: 'Connected devices' },
  { value: 'marketing', label: 'Marketing & SEO' },
  { value: 'it_setup', label: 'IT setup' },
  { value: 'security', label: 'Cyber security' },
  { value: 'design', label: 'CAD & 3D Design' },
  { value: 'other', label: 'Other' },
] as const;

export type ProjectType = (typeof PROJECT_TYPES)[number]['value'];

export function contactHref(service: ProjectType, offerId?: string) {
  const query = new URLSearchParams({ service });
  if (offerId) query.set('offer', offerId);
  return `/contact?${query.toString()}`;
}

export const RATE_LIMIT_MS = 5 * 60 * 1000;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateContactStep(data: ContactFormData, stepIndex: number): string | null {
  if (stepIndex === 0 && !data.project_type) {
    return 'Please select a service type';
  }
  if (stepIndex === 1) {
    if (!data.name.trim()) return 'Name is required';
    if (!data.email.trim()) return 'Email is required';
    if (!EMAIL_REGEX.test(data.email.trim())) return 'Please enter a valid email';
  }
  if (stepIndex === 2) {
    if (!data.message.trim()) return 'Message is required';
    if (data.message.trim().length < MIN_MESSAGE_LENGTH) {
      return `Message must be at least ${MIN_MESSAGE_LENGTH} characters`;
    }
  }
  return null;
}

export function checkSubmissionRateLimit(lastSubmissionMs: number): string | null {
  const elapsed = Date.now() - lastSubmissionMs;
  if (elapsed < RATE_LIMIT_MS) {
    const remainingMinutes = Math.ceil((RATE_LIMIT_MS - elapsed) / 1000 / 60);
    return `Please wait ${remainingMinutes} minutes before submitting again`;
  }
  return null;
}

export function mapSubmissionError(error: unknown): string {
  const rawMessage =
    error instanceof Error ? error.message : 'Failed to send message. Please try again.';
  const normalized = rawMessage.toLowerCase();
  if (normalized.includes('recaptcha') || normalized.includes('not configured')) {
    return 'The form is temporarily unavailable. Your message has not been sent. Please try again later.';
  }
  if (
    normalized.includes('gmail_api') ||
    normalized.includes('invalid grant') ||
    normalized.includes('oauth') ||
    normalized.includes('access token')
  ) {
    return 'Email service is temporarily unavailable. Please try again in a few minutes.';
  }
  return rawMessage;
}

/** One deadline covers script loading, readiness and token creation. Delivery only starts after this resolves. */
export async function getRecaptchaToken(siteKey: string): Promise<string> {
  let poll: ReturnType<typeof setTimeout> | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let expired = false;
  try {
    return await new Promise<string>((resolve, reject) => {
      timeout = setTimeout(() => {
        expired = true;
        reject(new Error('reCAPTCHA verification timed out'));
      }, 10_000);

      function verify() {
        const captcha = window.grecaptcha;
        if (!captcha) {
          poll = setTimeout(verify, 250);
          return;
        }
        try {
          captcha.ready(() => {
            if (expired) return;
            Promise.resolve()
              .then(() => captcha.execute(siteKey, { action: 'contact_form' }))
              .then(resolve, reject);
          });
        } catch (error) {
          reject(error);
        }
      }
      verify();
    });
  } finally {
    clearTimeout(timeout);
    clearTimeout(poll);
  }
}

function getEmailSettings() {
  const serviceId = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  const templateId = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
  return serviceId && templateId && publicKey ? { serviceId, templateId, publicKey } : null;
}

export function canDeliverEnquiries(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && getEmailSettings());
}

export async function submitContactForm(data: ContactFormData): Promise<void> {
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  if (!siteKey) throw new Error('reCAPTCHA site key is not configured');
  const emailSettings = getEmailSettings();
  if (!emailSettings) throw new Error('Email service is not configured');

  const token = await getRecaptchaToken(siteKey);
  const emailjs = await import('@emailjs/browser');

  await emailjs.send(
    emailSettings.serviceId,
    emailSettings.templateId,
    {
      name: data.name.trim(),
      email: data.email.trim(),
      project_type: data.project_type,
      message: contactMessage(data),
      time: new Date().toLocaleString(),
      recaptcha_token: token,
    },
    emailSettings.publicKey
  );
}

export function contactMessage(data: ContactFormData): string {
  const offer = getPricingOffer(data.offerId, data.project_type);
  const details = [`[Urgency: ${data.urgency}]`];
  if (offer) details.push(`[Selected offer: ${offer.name} · ${offerPrice(offer)}]`);
  return `${details.join('\n')}\n\n${data.message}`;
}

export const emptyContactFormData: ContactFormData = {
  name: '',
  email: '',
  message: '',
  project_type: '',
  urgency: 'normal',
};
