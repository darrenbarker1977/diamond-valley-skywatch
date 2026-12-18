// Readable provider fields; missing values remain unknown.
const text=value=>typeof value==='string'?value.trim().slice(0,180):'';
const TYPES={B738:'Boeing 737-800',B737:'Boeing 737-700',B739:'Boeing 737-900',B38M:'Boeing 737 MAX 8',B39M:'Boeing 737 MAX 9',B744:'Boeing 747-400',B748:'Boeing 747-8',B752:'Boeing 757-200',B763:'Boeing 767-300',B772:'Boeing 777-200',B77W:'Boeing 777-300ER',B788:'Boeing 787-8',B789:'Boeing 787-9',B78X:'Boeing 787-10',A319:'Airbus A319',A320:'Airbus A320',A321:'Airbus A321',A20N:'Airbus A320neo',A21N:'Airbus A321neo',A333:'Airbus A330-300',A359:'Airbus A350-900',A388:'Airbus A380-800',BCS3:'Airbus A220-300',BCS1:'Airbus A220-100',DH8D:'De Havilland Dash 8-400',E190:'Embraer 190',E195:'Embraer 195',E295:'Embraer E195-E2',CRJ9:'Bombardier CRJ900',AT72:'ATR 72',C172:'Cessna 172'};
export function flightRecord(row){
 const airport=value=>{const code=text(value?.iata)||text(value?.icao),name=text(value?.airport);return [code,name].filter(Boolean).join(' · ')||'Not supplied';};
 const type=text(row?.aircraft?.icao)||text(row?.aircraft?.iata);
 return {number:text(row?.flight?.iata)||text(row?.flight?.icao)||'Flight number not supplied',callsign:text(row?.flight?.icao),airline:text(row?.airline?.name)||'Airline not supplied',type:TYPES[type]?TYPES[type]+' · '+type:type||'Aircraft type not supplied',registration:text(row?.aircraft?.registration)||'Not supplied',departure:airport(row?.departure),arrival:airport(row?.arrival),date:text(row?.flight_date)||'Not supplied',status:text(row?.flight_status)||'Not supplied',updated:text(row?.live?.updated)};
}
