'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  CONTACT_FORM_STEPS,
  MIN_MESSAGE_LENGTH,
  PROJECT_TYPES,
  canDeliverEnquiries,
  checkSubmissionRateLimit,
  contactMessage,
  emptyContactFormData,
  mapSubmissionError,
  submitContactForm,
  validateContactStep,
  type ContactFormData,
  type ProjectType,
} from '@/lib/contact-form';
import { getPricingOffer, offerPrice } from '@/lib/pricing-data';
import { ELECTRICAL_CREDENTIALS } from '@/lib/site';
import { cn } from '@/lib/utils';

interface ContactFormProps {
  initialService?: ProjectType;
  initialOfferId?: string;
}

type Field = keyof ContactFormData;
type FormIssue = { message: string; field?: Field };

const inputClass =
  'w-full min-h-12 scroll-mt-24 rounded-lg border border-muted-foreground bg-background px-3 py-2.5 text-base text-foreground focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary aria-[invalid=true]:border-destructive';

export function ContactEnquiryForm() {
  const query = useSearchParams();
  const service = query.get('service');
  const initialService = PROJECT_TYPES.find(({ value }) => value === service)?.value;
  const offer = getPricingOffer(query.get('offer'), initialService ?? '');
  return (
    <ContactForm
      key={`${initialService}/${offer?.id}`}
      initialService={initialService}
      initialOfferId={offer?.id}
    />
  );
}

function EnquiryCopy({ data }: { data: ContactFormData }) {
  const [result, setResult] = useState<'copied' | 'manual'>();
  const service = PROJECT_TYPES.find(({ value }) => value === data.project_type)?.label;
  const draft = [service, data.name, data.email, '', contactMessage(data)].join('\n');
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setResult('copied');
    } catch {
      setResult('manual');
    }
  }
  return (
    <div className="mt-3 text-sm">
      <Button type="button" variant="outline" onClick={copy}>
        <Copy aria-hidden size={16} /> Copy enquiry
      </Button>
      <span role="status" className="ml-2">
        {result === 'copied' && 'Copied to clipboard.'}
        {result === 'manual' && 'Select and copy your enquiry below.'}
      </span>
      {result === 'manual' && (
        <textarea
          readOnly
          className={cn(inputClass, 'mt-2')}
          rows={6}
          aria-label="Enquiry to copy"
          value={draft}
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}

function ContactForm({ initialService, initialOfferId }: ContactFormProps) {
  const [step, setStep] = useState(initialService ? 1 : 0);
  const [formData, setFormData] = useState<ContactFormData>(() => ({
    ...emptyContactFormData,
    project_type: initialService ?? '',
    offerId: initialOfferId,
  }));
  const offer = getPricingOffer(formData.offerId, formData.project_type);
  const selectedService = PROJECT_TYPES.find(({ value }) => value === formData.project_type);
  const deliveryAvailable = canDeliverEnquiries();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [issue, setIssue] = useState<FormIssue | null>(null);
  const lastSubmissionRef = useRef(0);
  const submittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shouldFocusHeading = useRef(false);
  const id = useId();
  const errorId = `${id}-error`;
  const lastStep = CONTACT_FORM_STEPS.length - 1;

  useLayoutEffect(() => {
    if (!shouldFocusHeading.current) return;
    shouldFocusHeading.current = false;
    headingRef.current?.focus();
  }, [step, sent]);

  useLayoutEffect(() => {
    if (!issue) return;
    if (!issue.field) {
      document.getElementById(errorId)?.focus();
      return;
    }
    formRef.current?.querySelector<HTMLElement>(`[name="${issue.field}"]`)?.focus();
  }, [issue, errorId]);

  const updateField = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'project_type' && { offerId: getPricingOffer(previous.offerId, value)?.id }),
      ...(name === 'project_type' && value !== 'electrical' && previous.urgency === 'emergency'
        ? { urgency: 'normal' }
        : {}),
    }));
    if (!issue?.field || issue.field === name) setIssue(null);
  };

  const showStep = (next: number) => {
    shouldFocusHeading.current = true;
    setIssue(null);
    setStep(next);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validationError = validateContactStep(formData, step);
    if (validationError) {
      let field: Field = 'message';
      if (step === 0) field = 'project_type';
      if (step === 1) field = formData.name.trim() ? 'email' : 'name';
      setIssue({ field, message: validationError });
      return;
    }

    if (step < lastStep) {
      showStep(step + 1);
      return;
    }

    const rateLimitError = checkSubmissionRateLimit(lastSubmissionRef.current);
    if (rateLimitError) {
      setIssue({ message: rateLimitError });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setIssue(null);
    try {
      await submitContactForm(formData);
      lastSubmissionRef.current = Date.now();
      shouldFocusHeading.current = true;
      setSent(true);
    } catch (error) {
      setIssue({ message: mapSubmissionError(error) });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const fieldError = (field: Field) =>
    issue?.field === field ? (
      <p id={errorId} role="alert" className="mt-2 text-sm font-medium text-destructive">
        {issue.message}
      </p>
    ) : null;

  const describedBy = (field: Field, hint?: string) =>
    [hint, issue?.field === field ? errorId : undefined].filter(Boolean).join(' ') || undefined;

  if (sent) {
    return (
      <div className="space-y-4">
        <h2
          tabIndex={-1}
          ref={headingRef}
          className="scroll-mt-24 font-display text-2xl font-semibold outline-none"
        >
          Enquiry sent
        </h2>
        <p className="text-muted-foreground">
          Thanks for getting in touch. I’ll reply to the email address you provided.
        </p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => {
            setFormData(emptyContactFormData);
            showStep(0);
            setSent(false);
          }}
        >
          Start another enquiry
        </Button>
      </div>
    );
  }

  const title = ['What can I help with?', 'Your contact details', 'Tell me about the job'][step];
  const messageHint =
    formData.project_type === 'electrical'
      ? 'Include your suburb, what needs doing and any access restrictions.'
      : 'Describe what you need and include a website link if you have one.';

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Project enquiry"
      aria-busy={isSubmitting}
    >
      {!deliveryAvailable && (
        <p
          id={`${id}-delivery`}
          className="mb-4 rounded-lg border border-border bg-surface-1 px-3 py-2 text-sm"
        >
          Online enquiries are temporarily unavailable. Please check back later.
        </p>
      )}
      <ol aria-label="Enquiry steps" className="mb-6 grid grid-cols-3 gap-2">
        {CONTACT_FORM_STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? 'step' : undefined}
            className={cn(
              'flex min-w-0 items-start gap-1.5 border-t-2 pt-2 text-xs leading-tight',
              index <= step
                ? 'border-primary text-foreground'
                : 'border-border text-muted-foreground',
              index === step && 'font-semibold'
            )}
          >
            {index < step ? (
              <Check size={14} className="shrink-0 text-primary" aria-hidden />
            ) : (
              index + 1
            )}
            <span>{label}</span>
          </li>
        ))}
      </ol>

      <h2
        id={id}
        ref={headingRef}
        tabIndex={-1}
        className="mb-4 scroll-mt-24 font-display text-2xl font-semibold outline-none"
      >
        {title}
      </h2>

      <fieldset
        disabled={isSubmitting}
        className="min-w-0"
        aria-labelledby={step > 0 ? id : undefined}
      >
        {step > 0 && selectedService && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 border-b pb-1">
            <p className="text-sm font-semibold">{selectedService.label}</p>
            <button
              type="button"
              className="min-h-11 text-sm font-medium text-primary underline underline-offset-4"
              onClick={() => showStep(0)}
            >
              Change service
            </button>
          </div>
        )}
        {formData.project_type === 'electrical' && (
          <p className="mb-3 text-sm text-muted-foreground">{ELECTRICAL_CREDENTIALS}</p>
        )}
        {offer && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 rounded-lg border bg-surface-1 px-3 py-2">
            <p className="text-sm">
              <span className="block text-muted-foreground">Selected offer</span>
              <strong>{offer.name}</strong> · {offerPrice(offer)}
            </p>
            <button
              type="button"
              aria-label="Remove selected offer"
              className="min-h-11 text-sm font-medium text-primary underline underline-offset-4"
              onClick={() => {
                setFormData((previous) => ({ ...previous, offerId: undefined }));
                headingRef.current?.focus();
              }}
            >
              Remove
            </button>
          </div>
        )}
        {step === 0 && (
          <>
            <div
              role="radiogroup"
              aria-labelledby={id}
              aria-required="true"
              aria-invalid={issue?.field === 'project_type'}
              aria-describedby={describedBy('project_type')}
              className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2"
            >
              {PROJECT_TYPES.map((type) => (
                <label
                  key={type.value}
                  className={cn(
                    'flex min-h-12 min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-sm leading-snug transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary sm:px-3',
                    formData.project_type === type.value
                      ? 'border-primary bg-primary/10 font-semibold'
                      : 'border-muted-foreground bg-background hover:border-primary'
                  )}
                >
                  <input
                    type="radio"
                    name="project_type"
                    required
                    value={type.value}
                    checked={formData.project_type === type.value}
                    onChange={updateField}
                    className="h-4 w-4 shrink-0 scroll-mt-24 accent-primary focus:outline-none"
                  />
                  <span className="min-w-0 break-words">{type.label}</span>
                </label>
              ))}
            </div>
            {fieldError('project_type')}
          </>
        )}

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor={`${id}-name`} className="mb-1.5 block text-sm font-semibold">
                Name
              </label>
              <input
                type="text"
                id={`${id}-name`}
                name="name"
                autoComplete="name"
                required
                aria-invalid={issue?.field === 'name'}
                aria-describedby={describedBy('name')}
                value={formData.name}
                onChange={updateField}
                className={inputClass}
              />
              {fieldError('name')}
            </div>
            <div className="min-w-0">
              <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-semibold">
                Email address
              </label>
              <input
                type="email"
                id={`${id}-email`}
                name="email"
                autoComplete="email"
                inputMode="email"
                required
                aria-invalid={issue?.field === 'email'}
                aria-describedby={describedBy('email')}
                value={formData.email}
                onChange={updateField}
                className={inputClass}
              />
              {fieldError('email')}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label htmlFor={`${id}-message`} className="mb-1.5 block text-sm font-semibold">
                What do you need done?
              </label>
              <p id={`${id}-hint`} className="mb-2 text-sm leading-relaxed text-muted-foreground">
                {messageHint} Use at least {MIN_MESSAGE_LENGTH} characters.
              </p>
              <textarea
                id={`${id}-message`}
                name="message"
                required
                minLength={MIN_MESSAGE_LENGTH}
                aria-invalid={issue?.field === 'message'}
                aria-describedby={describedBy('message', `${id}-hint`)}
                value={formData.message}
                onChange={updateField}
                rows={4}
                className={`${inputClass} block resize-y`}
              />
              {fieldError('message')}
            </div>
            <div>
              <label htmlFor={`${id}-urgency`} className="mb-1.5 block text-sm font-semibold">
                Preferred timing{' '}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <select
                id={`${id}-urgency`}
                name="urgency"
                value={formData.urgency}
                onChange={updateField}
                className={inputClass}
                aria-describedby={
                  formData.project_type === 'electrical' ? `${id}-availability` : undefined
                }
              >
                <option value="normal">Flexible</option>
                <option value="soon">Soon, subject to availability</option>
                {formData.project_type === 'electrical' && (
                  <option value="emergency">Urgent electrical work</option>
                )}
              </select>
              {formData.project_type === 'electrical' && (
                <p id={`${id}-availability`} className="mt-2 text-sm text-muted-foreground">
                  Urgent appointments depend on availability. This form is for enquiries only.
                </p>
              )}
            </div>
          </div>
        )}

        {issue && !issue.field && (
          <p
            id={errorId}
            tabIndex={-1}
            role="alert"
            className="mt-4 scroll-mt-24 rounded-lg border border-destructive/50 p-3 text-sm text-destructive"
          >
            {issue.message}
          </p>
        )}

        {step === lastStep && (!deliveryAvailable || (issue && !issue.field)) && (
          <EnquiryCopy data={formData} />
        )}

        <div className="mt-6 flex flex-wrap items-stretch gap-2">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => showStep(step - 1)}
              className="min-h-12 gap-1"
            >
              <ArrowLeft size={16} aria-hidden /> Back
            </Button>
          )}
          <Button
            type="submit"
            disabled={step === lastStep && !deliveryAvailable}
            aria-describedby={
              step === lastStep && !deliveryAvailable ? `${id}-delivery` : undefined
            }
            className="min-h-12 flex-1 gap-2"
          >
            {step === lastStep ? (
              isSubmitting ? (
                'Sending…'
              ) : issue && !issue.field ? (
                'Retry enquiry'
              ) : (
                'Send enquiry'
              )
            ) : (
              <>
                Continue <ArrowRight size={16} aria-hidden />
              </>
            )}
          </Button>
        </div>

        {step === lastStep && deliveryAvailable && (
          <p className="mt-3 text-xs text-muted-foreground">This form is protected by reCAPTCHA.</p>
        )}
      </fieldset>
    </form>
  );
}
