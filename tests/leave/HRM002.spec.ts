import { expect, test } from '@playwright/test';

test.describe('HRM002 - Assign Casual Leave', () => {
  test('assigns Casual Leave to Sai Latha Nizampatnam for the specified dates', async ({ page }) => {
    await test.step('Open the AscendQE HRM login page', async () => {
      await page.goto('https://ascendqe.org/');
      await expect(page.getByRole('textbox', { name: 'Username', exact: true }).describe('Username field on the AscendQE HRM login page')).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Password', exact: true }).describe('Password field on the AscendQE HRM login page')).toBeVisible();
    });

    await test.step('Log in as the Admin user', async () => {
      const username = page.getByRole('textbox', { name: 'Username', exact: true }).describe('Username field on the AscendQE HRM login page');
      await username.fill('AscendQETest');
      await expect(username).toHaveValue('AscendQETest');

      const password = process.env.HRM_PASSWORD;
      if (!password) {
        throw new Error('Set HRM_PASSWORD in the local environment before running HRM002.');
      }
      const passwordField = page.getByRole('textbox', { name: 'Password', exact: true }).describe('Password field on the AscendQE HRM login page');
      await passwordField.fill(password);
      await expect(passwordField).toHaveValue(/.+/);

      await page.getByRole('button', { name: 'Login' }).describe('Login button that submits the Admin credentials').click();
      await expect(page.getByText('Dashboard', { exact: true }).describe('Admin Dashboard heading after login')).toBeVisible();
    });

    await test.step('Navigate to the Leave page', async () => {
      await page.locator('//li[@role="none"][.//*[normalize-space()="Leave" or normalize-space(@value)="Leave"]]//a[normalize-space()="Leave"]').describe('Leave link in the top navigation menu').click();
      await expect(page.getByRole('link', { name: 'Assign Leave', exact: true }).describe('Assign Leave link on the Leave page')).toBeVisible();
    });

    await test.step('Open the Assign Leave form', async () => {
      await page.getByRole('link', { name: 'Assign Leave', exact: true }).describe('Assign Leave link beside the Leave List submenu').click();
      await expect(page.getByRole('textbox', { name: 'Type for hints...', exact: true }).describe('Employee name autocomplete field on Assign Leave form')).toBeVisible();
    });

    await test.step('Select the employee and Casual Leave type', async () => {
      const employee = page.getByRole('textbox', { name: 'Type for hints...', exact: true }).describe('Employee name autocomplete field on Assign Leave form');
      await employee.fill('Sai Latha Nizampatnam');
      await page.getByRole('option', { name: 'Sai Latha Nizampatnam' }).describe('Sai Latha Nizampatnam employee suggestion').click();
      await expect(employee).toHaveValue('Sai Latha Nizampatnam');

      const leaveType = page.locator('[id="82pdev-42"]').describe('Leave Type selector on Assign Leave form');
      await leaveType.selectOption({ label: 'Casual Leave' });
      await expect(leaveType.locator('option:checked').describe('Currently selected Leave Type option on Assign Leave form')).toHaveText('Casual Leave');
      await expect(page.getByText('Casual Leave', { exact: true }).describe('Selected Casual Leave type on Assign Leave form')).toBeVisible();
    });

    await test.step('Set the leave date range', async () => {
      await page.locator('.oxd-icon.bi-calendar').first().describe('Calendar icon for the From Date field').click();
      await expect(page.locator('div.oxd-calendar-wrapper').describe('Date picker calendar for the From Date field')).toBeVisible();

      const fromDate = page.locator('#radi34-4b').getByRole('textbox', { name: 'yyyy-mm-dd' }).describe('From Date input on Assign Leave form');
      await fromDate.fill('2026-12-08');
      await expect(fromDate).toHaveValue('2026-12-08');

      const toDate = page.locator('#lbydxa-4d').getByRole('textbox', { name: 'yyyy-mm-dd' }).describe('To Date input on Assign Leave form');
      await toDate.focus();
      await page.locator('#fh2umc-4g > .oxd-icon').describe('Calendar icon for the To Date field').click();
      await expect(page.locator('div.oxd-calendar-wrapper').describe('Date picker calendar for the To Date field')).toBeVisible();
      await toDate.fill('2026-12-09');
      await expect(toDate).toHaveValue('2026-12-09');
    });

    await test.step('Assign the leave and verify the successful save message', async () => {
      await page.getByRole('button', { name: 'Assign' }).describe('Assign button that submits the leave request').click();
      await expect(page.getByText('Successfully Saved', { exact: true }).describe('Successful save confirmation for the leave assignment')).toBeVisible();
    });
  });
});
