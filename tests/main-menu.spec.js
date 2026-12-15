import {headerControl} from './fixtures.js';
import {test,expect} from './fixtures.js';
test('Home, Forecast and Navigator use the same header node, artwork and buttons',async({page},info)=>{
 await page.goto('/');const menu=page.locator('#app-header nav');
 await expect(menu.locator('button')).toHaveText(['Home','Forecast','Navigator']);
 await page.locator('#app-header').evaluate(el=>el.dataset.identity='same-actual-header');
 const baseline=await page.locator('#app-header').boundingBox();
 await menu.locator('[data-open-section=objects]').click();await expect(page.locator('#navigator')).toBeVisible();
 await expect(page.locator('#app-header')).toHaveAttribute('data-identity','same-actual-header');await expect(menu).toBeVisible();await expect(menu.locator('[data-open-section=objects]')).toHaveAttribute('aria-current','page');
 const navigatorBox=await page.locator('#app-header').boundingBox();expect(navigatorBox.width).toBe(baseline.width);expect(navigatorBox.height).toBe(baseline.height);
 await expect(page.locator('#navigator .dv-nav-main-menu')).toHaveCount(0);await expect(page.locator('#navigator .dv-nav-brand-art')).toHaveCount(0);
 await page.locator('[data-nav-section=equipment]').click();await menu.locator('[data-open-section=objects]').click();await expect(page.locator('.dv-nav-browser')).toBeVisible();
 await page.screenshot({path:`/tmp/skywatch-${info.project.name}-shared-header.png`,fullPage:true});
 await menu.locator('[data-app-view=home]').click();await expect(page.locator('#navigator')).not.toBeVisible();await expect(page.locator('#home-view')).toBeVisible();
 await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await menu.locator('[data-app-view=forecast]').click();await expect(page.locator('#forecast-view')).toBeVisible();await expect(page.locator('#navigator')).not.toBeVisible();await expect(page.locator('#app-header')).toHaveAttribute('data-identity','same-actual-header');
 await menu.locator('[data-open-section=objects]').click();await page.keyboard.press('Escape');await expect(page.locator('#forecast-view')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('title-bar night mode is shared across all three pages and remembered after reopening',async({page},info)=>{
 await page.route('https://api.open-meteo.com/**',route=>route.abort());
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');
 const toggle=page.locator('#header-night');await expect(toggle).toBeVisible();await expect(toggle).toHaveAttribute('aria-pressed','false');
 await toggle.click();await expect(page.locator('body')).toHaveClass(/dv-nav-night/);await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(page.locator('#header-night-state')).toHaveText('On');await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content','#090000');
 await page.screenshot({path:`/tmp/live-home-night-toggle-home-${info.project.name}.png`});
 await (await headerControl(page,'#launch')).click();await expect(toggle).toBeVisible();await expect(page.locator('#night')).toHaveAttribute('aria-pressed','true');await page.locator('#night').click();await expect(toggle).toHaveAttribute('aria-pressed','false');await toggle.click();
 await page.screenshot({path:`/tmp/live-home-night-toggle-navigator-${info.project.name}.png`});
 await (await headerControl(page,'#nav-to-forecast')).click();await expect(page.locator('#forecast-view')).toBeVisible();await expect(toggle).toBeVisible();await expect(toggle).toHaveAttribute('aria-pressed','true');await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(page.locator('body')).toHaveClass(/dv-nav-night/);
 await page.locator('#compass-launch').click();await expect(page.locator('#compass-night')).toHaveAttribute('aria-pressed','true');await page.locator('#compass-night').click();await expect(toggle).toHaveAttribute('aria-pressed','false');await expect(page.locator('#night')).toHaveAttribute('aria-pressed','false');await page.locator('#compass-close').click();
 await page.reload();await expect(toggle).toHaveAttribute('aria-pressed','false');await expect(page.locator('body')).not.toHaveClass(/dv-nav-night/);await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content','#071323');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});

test('the shared toggle still works when saving night mode is blocked',async({page})=>{
 await page.addInitScript(()=>{const get=Storage.prototype.getItem,set=Storage.prototype.setItem;Storage.prototype.getItem=function(key){if(key==='dvsky:night:v1')throw new DOMException('Unavailable','SecurityError');return get.call(this,key);};Storage.prototype.setItem=function(key,value){if(key==='dvsky:night:v1')throw new DOMException('Unavailable','SecurityError');return set.call(this,key,value);};});
 await page.route('https://api.open-meteo.com/**',route=>route.abort());await page.goto('/prototype/');const toggle=page.locator('#header-night');await toggle.click();await expect(page.locator('body')).toHaveClass(/dv-nav-night/);await expect(toggle).toHaveAttribute('aria-pressed','true');await toggle.click();await expect(page.locator('body')).not.toHaveClass(/dv-nav-night/);
});

