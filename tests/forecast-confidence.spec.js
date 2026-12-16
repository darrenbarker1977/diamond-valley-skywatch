import {readFile} from 'node:fs/promises';
import {test,expect,openHomeReader} from './fixtures.js';
import {modelWeather} from './official-fixture.mjs';
test.use({serviceWorkers:'block'});
const now='2026-12-16T02:50:00Z';
const official=JSON.parse(await readFile(new URL('./fixtures/weather-cloud-mismatch-20261215.json',import.meta.url),'utf8'));
function model(gem=false,conflict=true,missing=false){
 const d=modelWeather('Etc/GMT+6',0);d.hourly.time=d.hourly.time.map(t=>new Date(Date.parse(t+'Z')+36*86400000).toISOString().slice(0,16));d.latitude=gem?50.675636:50.684814;d.longitude=gem?-114.25952:-114.26578;
 d.hourly.cloud_cover=d.hourly.time.map(t=>missing?null:conflict&&t.startsWith('2026-12-15T')?((gem?{18:53,19:0,20:0}:{18:99,19:100,20:5})[Number(t.slice(11,13))]??0):0);
 return d;
}
async function setup(page,{stale=false,conflict=true,missing=false}={}){
 await page.clock.setFixedTime(new Date(now));
 const feed=structuredClone(official);if(stale)feed.fetchedAt='2026-12-15T12:57:59Z';else feed.fetchedAt='2026-12-16T02:47:00Z';
 await page.route('**/data/weather-diamond-valley.json',r=>r.fulfill({json:feed}));
 await page.route('https://api.open-meteo.com/**',r=>r.fulfill({json:model(new URL(r.request().url()).pathname.endsWith('/gem'),conflict,missing)}));
 await page.goto('/');await expect(page.locator('#home-tonight')).toHaveAttribute('data-date','2026-12-15');
}
test('the actual early-clearing mismatch is shown as uncertain/poor, never an all-night green light',async({page},info)=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await setup(page);await expect(page.locator('#home-tonight')).not.toHaveAttribute('data-state','green');await expect(page.locator('#home-tonight-verdict')).toContainText('3/10');await expect(page.locator('#home-tonight-conditions')).toContainText('flurries');await openHomeReader(page);await expect(page.locator('#forecast-reader-rating strong')).toHaveText('3/10 · Poor');await expect(page.locator('#forecast-reader-rating')).toHaveAttribute('data-confidence','Low');await expect(page.locator('#forecast-reader-rating')).toContainText('disagree');const cells=page.locator('#forecast-reader-hours .reader-cloud');await expect(cells.nth(1)).toContainText('0–100%');await expect(cells.nth(3)).toContainText('Partly cloudy');await expect(page.locator('#forecast-reader-window')).toContainText('Possible 10 PM');await page.screenshot({path:`/tmp/weather-trust-${info.project.name}.png`});expect(errors).toEqual([]);
});
test('a stale official cache cannot be hidden behind a freshly downloaded clear model',async({page})=>{
 await setup(page,{stale:true,conflict:false});await expect(page.locator('#home-tonight')).not.toHaveAttribute('data-state','green');await openHomeReader(page);await expect(page.locator('#forecast-reader-rating strong')).toHaveText('5/10 · Mixed');await expect(page.locator('#forecast-reader-rating')).toContainText('official forecast is unavailable');await expect(page.locator('#forecast-reader-rating')).toHaveAttribute('data-confidence','Low');
});
test('missing cloud values remain unverified, without an invented numeric rating',async({page})=>{
 await setup(page,{stale:true,conflict:false,missing:true});await openHomeReader(page);await expect(page.locator('#forecast-reader-rating strong')).toHaveText('Rating unavailable');await expect(page.locator('#forecast-reader-hours .reader-cloud').first()).toHaveText('—');await expect(page.locator('#home-tonight')).not.toHaveAttribute('data-state','green');
});
test('all five forecast cards show their own rating and confidence, with the same rating in the reader',async({page})=>{
 await setup(page);await page.locator('#nav-to-forecast').click();const f=page.frameLocator('#forecast-frame');await expect(f.locator('.day-rating')).toHaveCount(5);await expect(f.locator('.day-confidence')).toHaveCount(5);for(const i of [0,1,4]){await f.locator('#days .day').nth(i).click();const value=await f.locator('.day-rating').nth(i).textContent();await f.locator('.day-temperatures[open] .day-reader-open').click();await expect(page.locator('#forecast-reader-rating strong')).toContainText(value);await page.locator('#forecast-reader-close').click();}
});
test('a fresh agreeing clear forecast still earns green, while later nights retain lead-time uncertainty',async({page})=>{await setup(page,{conflict:false});const feed=structuredClone(official);feed.fetchedAt='2026-12-16T02:47:00Z';for(const n of feed.feature.properties.forecastGroup.forecasts){n.abbreviatedForecast.textSummary.en='Clear';n.cloudPrecip.en='Clear';n.textSummary.en='Clear';n.winds={periods:[]};}for(const h of feed.feature.properties.hourlyForecastGroup.hourlyForecasts){h.condition.en='Clear';h.wind.gust.value.en=10;}await page.route('**/data/weather-diamond-valley.json',r=>r.fulfill({json:feed}));await page.locator('#nav-to-forecast').click();const f=page.frameLocator('#forecast-frame');await f.locator('#refresh').click();await expect(f.locator('#days .day').first().locator('.pill')).toHaveText('GREEN LIGHT');await expect(f.locator('.day-rating').first()).toHaveText('10/10');await expect(f.locator('.day-confidence').nth(4)).toContainText('LOW');});
