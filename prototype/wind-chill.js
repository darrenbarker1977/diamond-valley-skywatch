// Standard North American wind-chill index (T <= 10 C, sustained V >= 5 km/h).
// ECCC coefficients: climate.weather.gc.ca/glossary_e.html; NWS validity:
// weather.gov/safety/cold-wind-chill-chart. This is a calculated comfort estimate.
export function estimatedWindChill(temperature,windKmh){
 if(!Number.isFinite(temperature)||!Number.isFinite(windKmh)||temperature>10||temperature< -150||windKmh<5||windKmh>500)return null;
 const p=windKmh**.16,value=13.12+.6215*temperature-11.37*p+.3965*temperature*p;
 return Number.isFinite(value)&&value<temperature?value:null;
}
export function visibleWindChill(temperature,windKmh){const value=estimatedWindChill(temperature,windKmh);return value!==null&&temperature-value>=2?Math.round(value):null;}
export const chillText=value=>'Feels '+String(value).replace('-','−')+'°';
export const chillHelp='Estimated wind chill from forecast air temperature and sustained wind, in shade; shown only when at least 2°C colder. It describes comfort, not the thermometer reading.';
