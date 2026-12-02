const { expect } = require('@playwright/test');

async function skipCinematic(page, method = 'click') {
  await page.locator('#cinematic-skip')[method]();
  await expect(page.locator('#ej-cinema')).toBeHidden();
}

module.exports = { skipCinematic };
