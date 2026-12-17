import {test as base,expect} from '@playwright/test';
export const test=base.extend({automaticLocation:[false,{option:true}],context:async({context,automaticLocation},use)=>{if(!automaticLocation)await context.addInitScript(()=>{try{localStorage.setItem('dvsky:location:auto:v1','off');}catch{}});await context.route('https://api.weather.gc.ca/**',r=>r.abort());await context.route('https://api.open-meteo.com/v1/gem?**',r=>r.abort());await context.route('**/data/weather-diamond-valley.json',r=>r.abort());await use(context);}});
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
export async function headerControl(page,selector){await closeHomePanel(page);if(await page.locator('#navigator').isVisible())await page.locator('#close').click();return page.locator(selector);}

// User-facing routes for the unified Home map and its tool drawers.
export async function openSkyTool(page,section='objects'){
 await expect(page.locator('body')).toHaveAttribute('data-sky-shell','ready');
 const drawer=page.locator('#navigator');
 if(section==='finder'){
  if(await drawer.isVisible())await page.locator('#close').click();
  await closeHomePanel(page);
  if(await page.locator('#home-guidance').isVisible())return;
  if(!await page.locator('#home-sky-target').isVisible())await selectMapTarget(page,'Moon',{details:false});
  await page.locator('#home-sky-guide').click();return;
 }
 if(await drawer.isVisible()){await page.locator('#sky-tool-page').selectOption(section);return;}
 if(await page.locator('#forecast-view').isVisible())await page.locator('#app-header [data-app-view=home]').click();
 if(section==='objects'&&await page.locator('#home-sky-target').isVisible()){await closeHomePanel(page);await page.locator('#home-target-details').click();return;}
 await openHomePanel(page,'tools');
 if(section==='objects'){await closeHomePanel(page);if(await page.locator('#home-guidance').isVisible())await page.locator('#home-guide-details').click();else{const id=await page.locator('#home-sky-canvas').getAttribute('data-selected-object')||'Moon';await selectMapTarget(page,id);}}
 else if(['equipment','finder-tools','time'].includes(section))await page.locator(`[data-tool-section="${section}"]`).click();
 else if(section==='mission')await page.locator('.home-mission').click();
 else if(section==='field')await page.locator('.field-home-link').click();
 else{await page.locator('.home-find-target').click();if(section!=='walkthrough')await page.locator('#sky-tool-page').selectOption(section);}
 await expect(drawer).toBeVisible();
}
export async function selectMapTarget(page,name,{details=true,guide=false}={}){
 await expect(page.locator('body')).toHaveAttribute('data-sky-shell','ready');
 if(await page.locator('#navigator').isVisible())await page.locator('#close').click();await closeHomePanel(page);
 if(await page.locator('#forecast-view').isVisible())await page.locator('#app-header [data-app-view=home]').click();
 await page.locator('#home-sky-search').click();await page.locator('#home-map-search').fill(name);
 const exact=page.locator('#home-map-search-results button').filter({has:page.locator(`.target-photo[data-object="${name}"]`)});
 if(await exact.count())await exact.first().click();else await page.locator('#home-map-search-results button').first().click();
 if(guide)await page.locator('#home-sky-guide').click();else if(details)await page.locator('#home-target-details').click();
}

export async function openGuideControls(page){const toggle=page.locator('#home-guide-toggle');if(await toggle.isVisible()&&await toggle.getAttribute('aria-expanded')==='false')await toggle.click();}
