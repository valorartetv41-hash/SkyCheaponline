import { useMemo, useState } from 'react';

const airports = [
  { code: 'MAD', city: 'Madrid', name: 'Adolfo Suárez Madrid-Barajas', latitude: 40.47, longitude: -3.56 },
  { code: 'BCN', city: 'Barcelona', name: 'Barcelona-El Prat', latitude: 41.30, longitude: 2.08 },
  { code: 'LIS', city: 'Lisboa', name: 'Humberto Delgado', latitude: 38.77, longitude: -9.13 },
  { code: 'CDG', city: 'París', name: 'Charles de Gaulle', latitude: 49.01, longitude: 2.55 },
  { code: 'FRA', city: 'Fráncfort', name: 'Frankfurt Airport', latitude: 50.03, longitude: 8.57 },
  { code: 'LHR', city: 'Londres', name: 'Heathrow', latitude: 51.47, longitude: -0.45 },
  { code: 'JFK', city: 'Nueva York', name: 'John F. Kennedy', latitude: 40.64, longitude: -73.78 },
  { code: 'DXB', city: 'Dubái', name: 'Dubai International', latitude: 25.25, longitude: 55.36 },
];

const airlines = [
  { code: 'iberia', name: 'Iberia', color: '#f05a4f', speedKph: 830 },
  { code: 'vueling', name: 'Vueling', color: '#f3bb28', speedKph: 810 },
  { code: 'air-france', name: 'Air France', color: '#4387e8', speedKph: 850 },
  { code: 'lufthansa', name: 'Lufthansa', color: '#edb83a', speedKph: 850 },
  { code: 'american', name: 'American Airlines', color: '#d24c55', speedKph: 870 },
  { code: 'emirates', name: 'Emirates', color: '#c53743', speedKph: 880 },
];

function project(latitude: number, longitude: number) {
  return { x: ((longitude + 180) / 360) * 900, y: ((85 - latitude) / 170) * 400 };
}

function distanceKm(a: typeof airports[number], b: typeof airports[number]) {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = toRadians(b.latitude - a.latitude);
  const longitudeDelta = toRadians(b.longitude - a.longitude);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)));
}

export default function RouteSimulator() {
  const [originCode, setOriginCode] = useState('MAD');
  const [destinationCode, setDestinationCode] = useState('BCN');
  const [airlineCode, setAirlineCode] = useState('iberia');
  const origin = airports.find((airport) => airport.code === originCode)!;
  const destination = airports.find((airport) => airport.code === destinationCode)!;
  const airline = airlines.find((item) => item.code === airlineCode)!;
  const distance = useMemo(() => distanceKm(origin, destination), [origin, destination]);
  const durationMinutes = Math.round(distance / airline.speedKph * 60 + 35);
  const start = project(origin.latitude, origin.longitude);
  const end = project(destination.latitude, destination.longitude);
  const controlX = (start.x + end.x) / 2;
  const controlY = Math.max(28, Math.min(start.y, end.y) - Math.max(36, Math.abs(start.x - end.x) * 0.12));
  const routePath = `M${start.x} ${start.y} Q${controlX} ${controlY} ${end.x} ${end.y}`;

  return (
    <section className="route-simulator" aria-labelledby="route-simulator-title">
      <div className="simulator-heading">
        <div><span>PLANIFICA A TU MANERA</span><h3 id="route-simulator-title">Simula tu próxima ruta</h3></div>
        <span className="simulation-tag"><i /> SIMULACIÓN</span>
      </div>
      <div className="simulator-layout">
        <div className="simulator-map">
          <svg aria-label={`Ruta simulada desde ${origin.city} hasta ${destination.city} con ${airline.name}`} role="img" viewBox="0 0 900 400">
            <defs>
              <pattern height="40" id="route-grid" patternUnits="userSpaceOnUse" width="60">
                <path d="M60 0H0V40" fill="none" stroke="#24508a" strokeOpacity=".25" />
              </pattern>
            </defs>
            <rect fill="#071b43" height="400" width="900" />
            <rect fill="url(#route-grid)" height="400" width="900" />
            <g fill="#13366a" stroke="#35609a" strokeOpacity=".55" strokeWidth="1.2">
              <path d="m62 88 33-26 50-9 23 13 44-4 20 13 37-1 18 20-20 13-34-2-15 18-31 1-11 22-26 7-13 26-22 4-14-18-25-5-6-25-24-7-6-23-20-8z" />
              <path d="m239 202 22 10 16 23-4 26-14 18-5 34-18 27-6 29-15 17-17-9 4-29-13-18 6-29-10-21 8-31 20-18 6-31z" />
              <path d="m411 81 25-13 36 4 23-11 30 8 28-7 35 15 38-1 24 12 44-2 35 14 40-2 37 15 5 17-32 10-25 17-27-1-25 18-22-5-19 19-30-2-21 16-24 0-17 18-21-6-8-26-24-3-10-20-27-4-13-25-23-7-5-28-24-16z" />
              <path d="m465 186 28 1 21 14 10 25-9 24 8 21-17 26-5 30-18 18-18-12-2-28-14-18 7-26-13-16 4-31-10-25 14-20z" />
              <path d="m673 248 22 6 17 19-3 26-18 9-8 31-19 18-16-15 5-31-12-21 12-27z" />
              <path d="m83 60 12-14 28-3 15 9-13 12-24 2z" />
            </g>
            <path d={routePath} fill="none" stroke={airline.color} strokeDasharray="8 8" strokeOpacity=".45" strokeWidth="3" />
            <path d={routePath} fill="none" id="planned-route" stroke={airline.color} strokeLinecap="round" strokeWidth="2" />
            {[{ point: start, airport: origin }, { point: end, airport: destination }].map(({ point, airport }) => (
              <g key={airport.code} transform={`translate(${point.x} ${point.y})`}>
                <circle fill={airline.color} fillOpacity=".22" r="11" />
                <circle fill={airline.color} r="4" />
                <text fill="#fff" fontSize="11" fontWeight="700" x="12" y="-10">{airport.code}</text>
              </g>
            ))}
            <g>
              <animateMotion dur="8s" repeatCount="indefinite" rotate="auto">
                <mpath href="#planned-route" />
              </animateMotion>
              <text fill={airline.color} fontSize="25" textAnchor="middle" x="0" y="8">✈</text>
            </g>
          </svg>
          <div className="map-simulator-caption"><span><i style={{ background: airline.color }} />{airline.name}</span><span>{origin.code} <b>→</b> {destination.code}</span></div>
        </div>
        <div className="simulator-controls">
          <label>Origen<select value={originCode} onChange={(event) => {
            const nextOrigin = event.target.value;
            setOriginCode(nextOrigin);
            if (nextOrigin === destinationCode) setDestinationCode(originCode);
          }}>{airports.map((airport) => <option key={airport.code} value={airport.code}>{airport.city} ({airport.code})</option>)}</select></label>
          <label>Destino<select value={destinationCode} onChange={(event) => setDestinationCode(event.target.value)}>{airports.filter((airport) => airport.code !== originCode).map((airport) => <option key={airport.code} value={airport.code}>{airport.city} ({airport.code})</option>)}</select></label>
          <label>Aerolínea<select value={airlineCode} onChange={(event) => setAirlineCode(event.target.value)}>{airlines.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
          <div className="route-estimates">
            <div><span>Distancia aprox.</span><strong>{distance.toLocaleString('es')} km</strong></div>
            <div><span>Duración estimada</span><strong>{Math.floor(durationMinutes / 60)} h {durationMinutes % 60} min</strong></div>
          </div>
          <p>Recorrido orientativo. Horarios, escalas y vuelos disponibles se confirman al buscar ofertas.</p>
        </div>
      </div>
      <style>{`
        .route-simulator{overflow:hidden;border:1px solid #e5e9e8;border-radius:14px;background:#fff}
        .simulator-heading{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:17px 19px}
        .simulator-heading>div>span{color:#75817e;font-size:8px;font-weight:850;letter-spacing:.14em}
        .simulator-heading h3{margin:5px 0 0;color:#17221f;font-size:18px}
        .simulation-tag{display:flex;align-items:center;gap:6px;border:1px solid #f2d9c6;border-radius:20px;padding:6px 9px;color:#a95c24;font-size:8px;font-weight:800;letter-spacing:.08em}
        .simulation-tag i{width:6px;height:6px;border-radius:50%;background:#ef8a3d}
        .simulator-layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(220px,.8fr);gap:14px;padding:0 14px 14px}
        .simulator-map{position:relative;overflow:hidden;min-width:0;border-radius:10px;background:#071b43}
        .simulator-map svg{display:block;width:100%;height:auto;min-height:230px}
        .map-simulator-caption{position:absolute;right:10px;bottom:10px;left:10px;display:flex;justify-content:space-between;gap:10px;border:1px solid #ffffff32;border-radius:7px;padding:8px 10px;background:#071b43df;color:#fff;font-size:9px;font-weight:750}
        .map-simulator-caption span{display:flex;align-items:center;gap:6px}.map-simulator-caption i{width:7px;height:7px;border-radius:50%}.map-simulator-caption b{color:#ff9b50}
        .simulator-controls{display:grid;align-content:start;gap:10px}
        .simulator-controls label{display:grid;gap:5px;color:#78827f;font-size:9px;font-weight:700}
        .simulator-controls select{width:100%;min-height:38px;border:1px solid #e1e6e4;border-radius:8px;padding:0 10px;background:#fff;color:#202925;font:inherit;font-size:11px}
        .route-estimates{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:2px}
        .route-estimates>div{display:grid;gap:4px;border-radius:8px;padding:9px;background:#f3f7f5}
        .route-estimates span{color:#7d8884;font-size:8px}.route-estimates strong{color:#1e342b;font-size:12px}
        .simulator-controls p{margin:0;color:#89928f;font-size:8px;line-height:1.5}
        @media(max-width:720px){.simulator-layout{grid-template-columns:1fr}.simulator-map svg{min-height:205px}.simulator-controls{grid-template-columns:repeat(2,minmax(0,1fr))}.simulator-controls label:nth-child(3),.route-estimates,.simulator-controls p{grid-column:1/-1}}
        @media(max-width:400px){.simulator-controls{grid-template-columns:1fr}.simulator-controls label:nth-child(3),.route-estimates,.simulator-controls p{grid-column:auto}.simulator-heading{align-items:flex-start;flex-direction:column}}
      `}</style>
    </section>
  );
}
