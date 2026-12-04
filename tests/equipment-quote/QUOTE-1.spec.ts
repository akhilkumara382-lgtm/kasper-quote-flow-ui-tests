import { expect, test } from '@playwright/test';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');
const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
/** Date picker / form format, e.g. 16-Dec-2026 */
const pickerDate = (d: Date) => `${pad(d.getDate())}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
/** My requests format, e.g. 2026-12-16 */
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const START_OFFSET_DAYS = 12;
const HIRE_WEEKS = 4;
const startDate = addDays(new Date(), START_OFFSET_DAYS);
// The app shows off-hire as the last day of the hire: start + weeks * 7 - 1.
const offHireDate = addDays(startDate, HIRE_WEEKS * 7 - 1);

test.describe('QUOTE-1 - Weekly Backhoe Loader request with operator', () => {
  test('adds one valid request to My requests and leaves it unsent', async ({ page }) => {
    await test.step('Open the Backhoe Loader quote form', async () => {
      await page.goto('/browse.html');
      await expect(page).toHaveURL(/\/browse\.html$/);

      // The walk verified this heading as the locator that opens the equipment details.
      await page.getByRole('heading', { name: 'Backhoe Loader', exact: true }).describe('Backhoe Loader equipment heading').click();
      await expect(page).toHaveURL(/\/equipment-detail\.html\?product=37$/);
      await expect(page.getByRole('heading', { name: 'Backhoe Loader', exact: true }).describe('Backhoe Loader heading on the equipment details page')).toBeVisible();
      await expect(page.getByRole('region', { name: 'Request a quote', exact: true }).describe('Request a quote form region for Backhoe Loader')).toBeVisible();
    });

    await test.step('Configure site, operator, date, weight, hire basis, and period', async () => {
      const site = page.locator('#site').describe('Site location selector for the quote request');
      await site.selectOption({ label: 'Abu Dhabi' });
      await expect(site).toHaveValue('Abu Dhabi');

      const operator = page.locator('#spec-op').describe('Operator selector for the quote request');
      await operator.selectOption({ label: 'With operator' });
      await expect(operator).toHaveValue('With operator');

      await page.getByRole('button', { name: 'Choose start date' }).describe('Date picker trigger for the quote start date').click();
      const startDay = page.getByRole('button', { name: pickerDate(startDate), exact: true }).describe(`Calendar day for ${pickerDate(startDate)}`);
      // The picker opens on the current month; page forward until the start date is shown.
      for (let i = 0; i < 12 && !(await startDay.isVisible()); i++) {
        await page.getByRole('button', { name: 'Next month', exact: true }).describe('Date picker next month button').click();
      }
      await startDay.click();
      const selectedStartDate = page.getByRole('button', { name: `start date: ${pickerDate(startDate)}`, exact: true }).describe('Selected start date displayed in the quote form');
      await expect(selectedStartDate).toBeVisible();
      await expect(selectedStartDate).toHaveAttribute('aria-label', `start date: ${pickerDate(startDate)}`);

      const weight = page.locator('#spec-0').describe('Operating weight selector for the quote request');
      await weight.selectOption({ label: '8 Ton (Standard)' });
      await expect(weight).toHaveValue('8 Ton (Standard)');

      const hireBasis = page.locator('#spec-hire').describe('Hire basis selector for the quote request');
      await hireBasis.selectOption({ label: 'Weekly' });
      await expect(hireBasis).toHaveValue('Weekly');

      const period = page.locator('//input[@id=//label[normalize-space()="Number of weeks *"]/@for]').describe('Number of weeks input for the quote request');
      await period.fill(String(HIRE_WEEKS));
      await expect(period).toHaveValue(String(HIRE_WEEKS));
      await expect(page.getByText(`Off-hire date: ${pickerDate(offHireDate)}`, { exact: true }).describe('Calculated off-hire date for the selected four-week period')).toBeVisible();
    });

    await test.step('Add one machine with blank notes to the quote list', async () => {
      const machineCount = page.getByRole('spinbutton', { name: 'Machines', exact: true }).describe('Machine quantity input for the quote request');
      await machineCount.fill('1');
      await expect(machineCount).toHaveValue('1');

      const notes = page.getByRole('textbox', { name: 'Notes (optional)', exact: true }).describe('Optional notes field left blank for this quote request');
      await expect(notes).toHaveValue('');

      await page.getByRole('button', { name: 'Add to quote list', exact: true }).describe('Button that submits the quote request to My requests').click();
      await expect(page).toHaveURL(/\/cart\.html$/);
      await expect(page.getByText('Added to your quote list', { exact: false }).describe('Confirmation that the request was added to the quote list')).toBeVisible();
    });

    await test.step('Verify the request details and unsent state in My requests', async () => {
      await expect(page.getByRole('heading', { name: 'My requests', exact: true }).describe('My requests page heading')).toBeVisible();
      const lineItems = page.locator('div.rfq-item').describe('Quote request line items in My requests');
      await expect(lineItems).toHaveCount(1);

      await expect(page.getByText('Backhoe Loader', { exact: true }).describe('Backhoe Loader line item name')).toBeVisible();
      await expect(page.getByText('Operator: With operator · Operating Weight: 8 Ton (Standard) · Hire Basis: Weekly', { exact: true }).describe('Configured operator, operating weight, and hire basis details')).toBeVisible();

      const requestPeriod = page.locator(`//div[normalize-space(text())="Period: ${HIRE_WEEKS} × Weekly · Start: ${isoDate(startDate)} · Off-hire: ${isoDate(offHireDate)} · Site: Abu Dhabi"]`).describe('Request period, dates, and site summary');
      await expect(requestPeriod).toBeVisible();
      await expect(requestPeriod).toContainText(isoDate(startDate));
      await expect(requestPeriod).toContainText(`${HIRE_WEEKS} × Weekly`);
      await expect(requestPeriod).toContainText('Abu Dhabi');
      await expect(requestPeriod).toContainText(`Off-hire: ${isoDate(offHireDate)}`);

      // Scope to the line item: the summary panel always shows "Quote sent by email" (delivery method, not status).
      await expect(lineItems.getByText(/\bsent\b/i).describe('Sent status on the request line item, which must not appear for an unsent request')).toHaveCount(0);
      await expect(page.getByText('Sign in or create an account to send your request.', { exact: false }).describe('Prompt showing the request has not been sent yet')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Sign in to send request', exact: true }).describe('Sign-in link required to send the quote request')).toBeVisible();
    });
  });
});
