import {test as base,expect} from '@playwright/test';
export const test=base.extend({automaticLocation:[false,{option:true}],context:async({context,automaticLocation},use)=>{if(!automaticLocation)await context.addInitScript(()=>localStorage.setItem('dvsky:location:auto:v1','off'));await context.route('https://api.weather.gc.ca/**',r=>r.abort());await context.route('https://api.open-meteo.com/v1/gem?**',r=>r.abort());await context.route('**/data/weather-diamond-valley.json',r=>r.abort());await use(context);}});
export {expect};

// The regular day card now opens an accordion; the explicit Full screen button opens the reader.
export async function closeForecastReader(page){
 const dialog=page.locator('#forecast-reader');if(await dialog.isVisible()){await dialog.locator('#forecast-reader-close').click();await expect(dialog).not.toBeVisible();return;}
 const scope=await page.locator('#days').count()?page:page.frameLocator('#forecast-frame'),panel=scope.locator('.day-temperatures[open]');await expect(panel).toHaveCount(1);await panel.locator('summary').click();await expect(scope.locator('.day-temperatures[open]')).toHaveCount(0);
}

export async function openHomePanel(page,tab='tools'){
 if(await page.locator('#home-weather-hours').isVisible())await page.locator('#home-tonight-open').click();
 const sheet=page.locator('#home-sky-sheet');
 if(!await sheet.isVisible()){if(tab==='location')await page.locator('#home-sky-place').click();else await page.locator(`[data-home-sheet="${tab}"]`).click();}
 else await sheet.locator(`[data-sky-tab="${tab}"]`).click();
 await expect(sheet.locator('#home-sheet-'+tab)).toBeVisible();
}
export async function closeHomePanel(page){const sheet=page.locator('#home-sky-sheet');if(await sheet.isVisible())await page.locator('#home-sheet-close').click();}
export async function openHomeReader(page){const expanded=await page.locator('#home-tonight-open').getAttribute('aria-expanded');if(expanded!=='true')await page.locator('#home-tonight-open').click();await page.locator('#home-hourly-full').click();}
// Follow the real sheet navigation before interacting with a Home-only tool.
export async function homeControl(page,selector){
 const locator=page.locator(selector);if(await locator.isVisible()||await page.locator('#navigator').isVisible())return locator;
 const tab=/ready-|data-ready-action/.test(selector)?'tools':/meteor|home-target/.test(selector)?'tonight':/location|place|coordinate|site-latitude|site-longitude|home-preparation/.test(selector)?'location':/home-manual|home-atlas|home-follow|data-home-atlas/.test(selector)?'layers':'tools';
 await openHomePanel(page,tab);return page.locator(selector);
}
export async function headerControl(page,selector){await closeHomePanel(page);return page.locator(selector);}
