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
  await expect(page.getByRole('radio', { name: 'Electrical work' })).toBeChecked();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Your contact details' })).toBeVisible();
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
