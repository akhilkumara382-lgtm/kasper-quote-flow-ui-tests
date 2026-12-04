import { expect, Page, test } from '@playwright/test';

async function openBackhoeQuoteForm(page: Page): Promise<void> {
  await page.goto('/browse.html');
  await expect(page).toHaveURL('https://dev.kasperpro.com/browse.html');

  await page.getByRole('heading', { name: 'Backhoe Loader', exact: true }).describe('Backhoe Loader equipment heading that opens its quote form').click();
  await expect(page).toHaveURL('https://dev.kasperpro.com/equipment-detail.html?product=37');
  await expect(page.getByRole('heading', { name: 'Backhoe Loader', exact: true }).describe('Backhoe Loader heading on the equipment details page')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Request a quote', exact: true }).describe('Request a quote form region for Backhoe Loader')).toBeVisible();
}

async function configureUnrealisticWeeklyQuote(
  page: Page,
  operatorName: 'With operator' | 'Without operator',
  startDateLabel: string,
  calendarDayLabel: string,
  weeks: string,
): Promise<void> {
  const site = page.locator('#site').describe('Site location selector for the quote request');
  await site.selectOption({ label: 'Abu Dhabi' });
  await expect(site).toHaveValue('Abu Dhabi');

  const operator = page.locator('#spec-op').describe('Operator selector for the quote request');
  await operator.selectOption({ label: operatorName });
  await expect(operator).toHaveValue(operatorName);

  const weight = page.locator('#spec-0').describe('Operating weight selector for the quote request');
  await weight.selectOption({ label: '8 Ton (Standard)' });
  await expect(weight).toHaveValue('8 Ton (Standard)');

  await page.getByRole('button', { name: 'Choose start date' }).describe('Date picker trigger for the quote start date').click();
  await page.getByRole('button', { name: calendarDayLabel, exact: true }).describe(`Calendar day ${calendarDayLabel} for the quote start date`).click();
  const selectedStartDate = page.getByRole('button', { name: `start date: ${startDateLabel}`, exact: true }).describe(`Selected quote start date ${startDateLabel}`);
  await expect(selectedStartDate).toBeVisible();
  await expect(selectedStartDate).toHaveAttribute('aria-label', `start date: ${startDateLabel}`);

  const hireBasis = page.locator('#spec-hire').describe('Hire basis selector for the quote request');
  await hireBasis.selectOption({ label: 'Weekly' });
  await expect(hireBasis).toHaveValue('Weekly');

  const period = page.getByRole('spinbutton', { name: 'Number of weeks', exact: true }).describe('Number of weeks input for the quote request');
  await period.fill(weeks);
  await expect(period).toHaveValue(weeks);
}

async function verifyQuoteListRemainsEmptyAndUnsent(page: Page): Promise<void> {
  await page.goto('/cart.html');
  await expect(page).toHaveURL('https://dev.kasperpro.com/cart.html');
  await expect(page.getByRole('heading', { name: 'My requests', exact: true }).describe('My requests page heading')).toBeVisible();

  const lineItems = page.locator('div.rfq-item').describe('Quote request line items in My requests');
  await expect(lineItems).toHaveCount(0);
  await expect(page.getByText(/Off-hire:/i).describe('Off-hire date summaries in My requests')).toHaveCount(0);
  await expect(page.getByText('sent', { exact: false }).describe('Sent status text, which must not appear before submission')).toBeHidden();
  await expect(page.getByText('Thank you for your request', { exact: false }).describe('Request submission thank-you message, which must not appear before submission')).toBeHidden();
}

test.describe('QUOTE-2 - Reject unrealistic weekly hire periods', () => {
  test('rejects 12345 weeks for a Backhoe Loader with operator', async ({ page }) => {
    await test.step('Open the Backhoe Loader quote form from Equipment', async () => {
      await openBackhoeQuoteForm(page);
    });

    await test.step('Configure the first weekly quote with the requested values', async () => {
      await configureUnrealisticWeeklyQuote(page, 'With operator', '16-Dec-2026', '16-Dec-2026', '12345');
    });

    await test.step('Block adding the quote and show the maximum-period validation', async () => {
      await page.getByRole('button', { name: 'Add to quote list', exact: true }).describe('Button that attempts to add the quote to My requests').click();
      await expect(page).toHaveURL('https://dev.kasperpro.com/equipment-detail.html?product=37');
      await expect(page.getByText(/maximum.{0,40}(period|weeks)/i).describe('Validation message stating the maximum allowed hire period')).toBeVisible();
    });

    await test.step('Verify My requests has no item or premature submitted status', async () => {
      await verifyQuoteListRemainsEmptyAndUnsent(page);
    });
  });

  test('rejects 1234 weeks for a Backhoe Loader without operator', async ({ page }) => {
    await test.step('Open the Backhoe Loader quote form from Equipment', async () => {
      await openBackhoeQuoteForm(page);
    });

    await test.step('Configure the repeated weekly quote with the requested values', async () => {
      await configureUnrealisticWeeklyQuote(page, 'Without operator', '08-Dec-2026', '08-Dec-2026', '1234');
    });

    await test.step('Block adding the quote and show the same maximum-period validation', async () => {
      await page.getByRole('button', { name: 'Add to quote list', exact: true }).describe('Button that attempts to add the quote to My requests').click();
      await expect(page).toHaveURL('https://dev.kasperpro.com/equipment-detail.html?product=37');
      await expect(page.getByText(/maximum.{0,40}(period|weeks)/i).describe('Validation message stating the maximum allowed hire period')).toBeVisible();
    });

    await test.step('Verify My requests has no item or premature submitted status', async () => {
      await verifyQuoteListRemainsEmptyAndUnsent(page);
    });
  });
});
