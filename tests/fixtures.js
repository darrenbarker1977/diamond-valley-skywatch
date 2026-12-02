import {test as base,expect} from '@playwright/test';
export const test=base.extend({context:async({context},use)=>{await context.route('https://api.weather.gc.ca/**',r=>r.abort());await context.route('https://api.open-meteo.com/v1/gem?**',r=>r.abort());await context.route('**/data/weather-diamond-valley.json',r=>r.abort());await use(context);}});
export {expect};

export async function closeForecastReader(page){const dialog=page.locator('#forecast-reader');await expect(dialog).toBeVisible();await dialog.locator('#forecast-reader-close').click();await expect(dialog).not.toBeVisible();}
