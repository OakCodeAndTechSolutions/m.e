import { expect, test } from '@playwright/test';

test('electrical work leads to an electrical enquiry', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View selected work' }).click();
  await page.getByRole('link', { name: /View my trade experience/ }).click();
  await expect(page).toHaveURL('/projects/filter/electrical');
  await expect(page.getByRole('heading', { name: 'My trade experience' })).toBeVisible();
  await expect(page.locator('main a[href="/projects/electrician-management-app"]')).toHaveCount(0);

  await page.getByRole('link', { name: 'Melbourne electrical services' }).click();
  await page.getByRole('link', { name: 'Request a quote', exact: true }).first().click();
  await expect(page).toHaveURL('/contact?service=electrical');
  const form = page.locator('form');
  await expect(form.getByRole('heading', { name: 'Your contact details' })).toBeVisible();
  await expect(form.getByText('Electrical work', { exact: true })).toBeVisible();
  await form.getByRole('button', { name: 'Change service' }).click();
  await expect(page.getByRole('radio', { name: 'Electrical work' })).toBeChecked();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Your contact details' })).toBeVisible();
});

test('quote details survive changing service, and incompatible options are cleared', async ({
  page,
}) => {
  await page.goto('/contact?service=website&offer=wordpress-larger');
  const form = page.locator('form');
  await expect(form.getByText('Larger Website', { exact: true })).toBeVisible();
  await form.getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByText('Name is required', { exact: true })).toBeVisible();
  await form.getByLabel('Name', { exact: true }).fill('Portfolio preview');
  await form.getByLabel('Email address', { exact: true }).fill('preview@example.invalid');
  await form.getByRole('button', { name: 'Continue' }).click();
  await form.getByLabel('What do you need done?').fill('Please quote the work.');
  await form.getByRole('button', { name: 'Change service' }).click();
  await form.getByRole('radio', { name: 'Electrical work' }).check();
  await expect(form.getByText('Larger Website', { exact: true })).toHaveCount(0);
  await form.getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByLabel('Name', { exact: true })).toHaveValue('Portfolio preview');
  await form.getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByLabel('What do you need done?')).toHaveValue('Please quote the work.');
  await form.getByLabel('Preferred timing').selectOption('emergency');
  await form.getByRole('button', { name: 'Back' }).click();
  await form.getByRole('button', { name: 'Change service' }).click();
  await form.getByRole('radio', { name: 'Website', exact: true }).check();
  await form.getByRole('button', { name: 'Continue' }).click();
  await form.getByRole('button', { name: 'Continue' }).click();
  await expect(form.getByLabel('Preferred timing')).toHaveValue('normal');
  await expect(form.getByRole('option', { name: 'Urgent electrical work' })).toHaveCount(0);

  await page.goto('/contact');
  await expect(form.getByRole('heading', { name: 'What can I help with?' })).toBeVisible();
});

test('software leads to the Smythy case study and its public calculator', async ({ page }) => {
  await page.goto('/projects');
  const filters = page.getByRole('navigation', { name: 'Filter projects' });
  await filters.getByRole('link', { name: 'Software', exact: true }).click();
  await expect(page).toHaveURL('/projects/filter/software');
  await page.getByRole('link', { name: /Read the build for Electrician Management App/ }).click();
  await expect(page).toHaveURL('/projects/electrician-management-app');
  await expect(page.getByRole('heading', { name: 'Electrician Management App' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Try the electrical calculators/ })).toHaveAttribute(
    'href',
    'https://smythy.app/'
  );
});
