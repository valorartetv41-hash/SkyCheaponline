import { useEffect, useState } from 'react';

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

type LiveFlight = {
  id: string;
  callsign: string | null;
  airline: string | null;
  origin: string | null;
  destination: string | null;
  latitude: number;
  longitude: number;
  altitudeMeters: number | null;
  speedKph: number | null;
  headingDegrees: number | null;
  updatedAt: string;
};

type LiveFlightsResponse = { flights: LiveFlight[] };
type FlightPoint = { latitude: number; longitude: number };

function project(latitude: number, longitude: number) {
  return { x: ((longitude + 180) / 360) * 900, y: ((85 - latitude) / 170) * 400 };
}

function toErrorMessage(status: number): string {
  if (status === 503) return 'Feed de la aerolínea pendiente de configurar';
  if (status === 502 || status === 504) return 'Feed de vuelos temporalmente no disponible';
  return `La API respondió ${status}`;
}

export default function LiveFlightMap() {
  const [flights, setFlights] = useState<LiveFlight[]>([]);
  const [status, setStatus] = useState(previewOnly ? 'Vista previa: API no desplegada' : 'Conectando con el feed de la aerolínea…');
  const [selectedFlight, setSelectedFlight] = useState<LiveFlight | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (previewOnly) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      try {
        const response = await fetch(`${apiUrl}/api/v1/flights/live`, { signal: controller.signal });
        if (!response.ok) {
          setStatus(toErrorMessage(response.status));
          setFlights([]);
        } else {
          const data = (await response.json()) as LiveFlightsResponse;
          setFlights(data.flights);
          setStatus(data.flights.length ? 'Feed conectado · actualización cada 30 s' : 'Feed conectado · no hay vuelos en el aire');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Unable to load live airline flights.', error);
          setStatus('No se pudo conectar con la API de SkyCheap');
          setFlights([]);
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(refresh, 30_000);
    }

    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  const projectedSelected = selectedFlight
    ? project(selectedFlight.latitude, selectedFlight.longitude)
    : null;

  return (
    <section className="live-flight-map">
      <div className="map-heading">
        <div>
          <span>SEGUIMIENTO EN DIRECTO</span>
          <h3>Mapa de vuelos</h3>
        </div>
        <div className="map-status"><i className={flights.length ? 'connected' : ''} />{status}</div>
      </div>
      <div className="map-frame">
        <svg aria-label="Mapa de seguimiento de vuelos de la aerolínea" className="flight-map" role="img" viewBox="0 0 900 400">
          <defs>
            <pattern height="40" id="map-grid" patternUnits="userSpaceOnUse" width="60">
              <path d="M60 0H0V40" fill="none" stroke="#24508a" strokeOpacity=".25" strokeWidth="1" />
            </pattern>
            <radialGradient id="map-glow"><stop stopColor="#0b4fae" stopOpacity=".36" /><stop offset="1" stopColor="#071b43" stopOpacity="0" /></radialGradient>
          </defs>
          <rect fill="#071b43" height="400" width="900" />
          <rect fill="url(#map-grid)" height="400" width="900" />
          <ellipse cx="450" cy="200" fill="url(#map-glow)" rx="500" ry="280" />
          <g fill="#13366a" stroke="#35609a" strokeOpacity=".55" strokeWidth="1.2">
            <path d="m62 88 33-26 50-9 23 13 44-4 20 13 37-1 18 20-20 13-34-2-15 18-31 1-11 22-26 7-13 26-22 4-14-18-25-5-6-25-24-7-6-23-20-8z" />
            <path d="m239 202 22 10 16 23-4 26-14 18-5 34-18 27-6 29-15 17-17-9 4-29-13-18 6-29-10-21 8-31 20-18 6-31z" />
            <path d="m411 81 25-13 36 4 23-11 30 8 28-7 35 15 38-1 24 12 44-2 35 14 40-2 37 15 5 17-32 10-25 17-27-1-25 18-22-5-19 19-30-2-21 16-24 0-17 18-21-6-8-26-24-3-10-20-27-4-13-25-23-7-5-28-24-16z" />
            <path d="m465 186 28 1 21 14 10 25-9 24 8 21-17 26-5 30-18 18-18-12-2-28-14-18 7-26-13-16 4-31-10-25 14-20z" />
            <path d="m673 248 22 6 17 19-3 26-18 9-8 31-19 18-16-15 5-31-12-21 12-27z" />
            <path d="m83 60 12-14 28-3 15 9-13 12-24 2z" />
            <path d="m389 74 15-14 27 3 6 11-18 11z" />
          </g>
          <g fill="none" stroke="#f47b16" strokeDasharray="7 8" strokeOpacity=".82" strokeWidth="2">
            {flights.filter((flight) => flight.origin && flight.destination).slice(0, 80).map((flight) => {
              const point = project(flight.latitude, flight.longitude);
              return <path d={`M${point.x - 35} ${point.y + 32} Q${point.x} ${point.y - 30} ${point.x + 35} ${point.y - 26}`} key={`route-${flight.id}`} />;
            })}
          </g>
          {flights.map((flight) => {
            const point = project(flight.latitude, flight.longitude);
            return (
              <g
                className="aircraft-marker"
                key={flight.id}
                onClick={() => setSelectedFlight(flight)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') setSelectedFlight(flight);
                }}
                role="button"
                tabIndex={0}
                transform={`translate(${point.x} ${point.y})`}
              >
                <circle className="flight-pulse" r="13" />
                <text dominantBaseline="central" textAnchor="middle" transform={`rotate(${flight.headingDegrees ?? 0})`}>✈</text>
                <title>{flight.callsign ?? flight.id}{flight.airline ? ` · ${flight.airline}` : ''}</title>
              </g>
            );
          })}
          {projectedSelected && (
            <g className="selected-flight" transform={`translate(${projectedSelected.x} ${projectedSelected.y})`}>
              <circle r="23" />
              <text y="-19">{selectedFlight?.callsign ?? selectedFlight?.id}</text>
            </g>
          )}
        </svg>
        <div className="map-controls">
          <button aria-label="Alejar el mapa" onClick={() => setZoom((value) => Math.max(1, value - 0.25))} type="button">−</button>
          <button aria-label="Acercar el mapa" onClick={() => setZoom((value) => Math.min(2, value + 0.25))} type="button">+</button>
          <span>{Math.round(zoom * 100)}%</span>
        </div>
        <div className="map-count">{flights.length} {flights.length === 1 ? 'vuelo' : 'vuelos'} · {flights.length ? 'EN DIRECTO' : 'SIN FEED'}</div>
      </div>
      {selectedFlight && (
        <div className="selected-details" aria-live="polite">
          <strong>{selectedFlight.callsign ?? selectedFlight.id}</strong>
          <span>{selectedFlight.airline ?? 'Aerolínea'}{selectedFlight.origin && selectedFlight.destination ? ` · ${selectedFlight.origin} → ${selectedFlight.destination}` : ''}</span>
          {selectedFlight.altitudeMeters !== null && <span>{Math.round(selectedFlight.altitudeMeters).toLocaleString('es')} m</span>}
          {selectedFlight.speedKph !== null && <span>{Math.round(selectedFlight.speedKph)} km/h</span>}
          <button onClick={() => setSelectedFlight(null)} type="button">Cerrar</button>
        </div>
      )}
      <style>{`
        .live-flight-map{overflow:hidden;border:1px solid #18376a;border-radius:14px;background:#091d43;color:#f3f6fc}
        .map-heading{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:17px 19px}
        .map-heading>div:first-child>span{color:#92afd6;font-size:8px;font-weight:850;letter-spacing:.14em}
        .map-heading h3{margin:5px 0 0;font-size:17px}
        .map-status{display:flex;align-items:center;gap:7px;color:#bdcce2;font-size:9px;text-align:right}
        .map-status i{width:7px;height:7px;border-radius:50%;background:#f47b16}
        .map-status i.connected{background:#3bd18a;box-shadow:0 0 10px #3bd18a}
        .map-frame{position:relative;overflow:hidden;background:#071b43}
        .flight-map{display:block;width:100%;height:auto;min-height:240px}
        .aircraft-marker{cursor:pointer}
        .aircraft-marker circle{fill:#0866f5;fill-opacity:.2}
        .aircraft-marker text{fill:#fff;font-size:17px;paint-order:stroke;stroke:#071b43;stroke-width:2px}
        .flight-pulse{animation:pulse 2s infinite}
        @keyframes pulse{0%,100%{r:10;fill-opacity:.18}50%{r:16;fill-opacity:.04}}
        .selected-flight circle{fill:none;stroke:#ff8a2a;stroke-width:2}
        .selected-flight text{fill:#fff;font-size:10px;text-anchor:middle;paint-order:stroke;stroke:#071b43;stroke-width:3px}
        .map-controls{position:absolute;top:12px;left:12px;display:flex;gap:5px;align-items:center}
        .map-controls button{width:29px;height:29px;border:1px solid #ffffff40;border-radius:8px;background:#fff;color:#071b43;font-size:18px;cursor:pointer}
        .map-controls span{margin-left:4px;color:#d4e0f4;font-size:8px}
        .map-count{position:absolute;bottom:12px;left:12px;border:1px solid #ffffff32;border-radius:8px;padding:8px 10px;background:#071b43df;color:#fff;font-size:9px;font-weight:750}
        .selected-details{display:flex;gap:12px;align-items:center;padding:11px 15px;border-top:1px solid #24436f;font-size:9px}
        .selected-details span{color:#b6c9e3}
        .selected-details button{margin-left:auto;border:0;background:none;color:#ff9b50;font-size:9px;cursor:pointer}
        @media(max-width:600px){.map-heading{align-items:flex-start;flex-direction:column}.map-status{text-align:left}.flight-map{min-height:220px}.selected-details{flex-wrap:wrap}}
      `}</style>
    </section>
  );
}
