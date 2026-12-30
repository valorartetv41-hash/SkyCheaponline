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

function project(latitude: number, longitude: number) {
  return { x: ((longitude + 180) / 360) * 900, y: ((85 - latitude) / 170) * 400 };
}

function responseStatus(status: number) {
  if (status === 503) return 'Feed de la aerolínea sin configurar';
  if (status === 502 || status === 504) return 'Feed temporalmente no disponible';
  return `Error de API ${status}`;
}

export default function LiveFlightMap() {
  const [flights, setFlights] = useState<LiveFlight[]>([]);
  const [status, setStatus] = useState(previewOnly ? 'Vista previa · API no desplegada' : 'Conectando feed de aerolínea…');
  const [selectedFlight, setSelectedFlight] = useState<LiveFlight | null>(null);
  const [zoom, setZoom] = useState(1);
  const [mapMode, setMapMode] = useState<'2d' | '3d'>('2d');

  useEffect(() => {
    if (previewOnly) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      try {
        const response = await fetch(`${apiUrl}/api/v1/flights/live`, { signal: controller.signal });
        if (!response.ok) {
          setStatus(responseStatus(response.status));
          setFlights([]);
        } else {
          const data = (await response.json()) as LiveFlightsResponse;
          setFlights(data.flights);
          setStatus(data.flights.length ? 'Feed conectado · actualiza cada 30 s' : 'Feed conectado · no hay vuelos activos');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Unable to load live airline flights.', error);
          setStatus('No se pudo conectar con la API');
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

  const selectedPoint = selectedFlight ? project(selectedFlight.latitude, selectedFlight.longitude) : null;

  return (
    <section className="live-ops-map">
      <div className="ops-map-heading">
        <div><span>MONITOREO DE FLOTA</span><h3>Vuelos en directo</h3></div>
        <div className="ops-heading-actions">
          <div className="ops-view-toggle" aria-label="Vista del mapa">
            <button aria-pressed={mapMode === '2d'} onClick={() => setMapMode('2d')} type="button">2D</button>
            <button aria-pressed={mapMode === '3d'} onClick={() => setMapMode('3d')} type="button">3D</button>
          </div>
          <div className="ops-feed-status"><i className={flights.length ? 'connected' : ''} />{status}</div>
        </div>
      </div>
      <div className={`ops-map-frame ${mapMode === '3d' ? 'globe-view' : ''}`}>
        <svg aria-label={`Mapa ${mapMode === '3d' ? 'globo 3D' : '2D'} en directo de vuelos de la aerolínea`} className="ops-world-map" role="img" viewBox="0 0 900 400" style={{ transform: `scale(${zoom})` }}>
          <defs>
            <pattern height="40" id="ops-grid" patternUnits="userSpaceOnUse" width="60"><path d="M60 0H0V40" fill="none" stroke="#24508a" strokeOpacity=".25" /></pattern>
            <radialGradient id="ops-glow"><stop stopColor="#0b4fae" stopOpacity=".36" /><stop offset="1" stopColor="#071b43" stopOpacity="0" /></radialGradient>
          </defs>
          <rect fill="#071b43" height="400" width="900" /><rect fill="url(#ops-grid)" height="400" width="900" /><ellipse cx="450" cy="200" fill="url(#ops-glow)" rx="500" ry="280" />
          <g fill="#13366a" stroke="#35609a" strokeOpacity=".55" strokeWidth="1.2">
            <path d="m62 88 33-26 50-9 23 13 44-4 20 13 37-1 18 20-20 13-34-2-15 18-31 1-11 22-26 7-13 26-22 4-14-18-25-5-6-25-24-7-6-23-20-8z" />
            <path d="m239 202 22 10 16 23-4 26-14 18-5 34-18 27-6 29-15 17-17-9 4-29-13-18 6-29-10-21 8-31 20-18 6-31z" />
            <path d="m411 81 25-13 36 4 23-11 30 8 28-7 35 15 38-1 24 12 44-2 35 14 40-2 37 15 5 17-32 10-25 17-27-1-25 18-22-5-19 19-30-2-21 16-24 0-17 18-21-6-8-26-24-3-10-20-27-4-13-25-23-7-5-28-24-16z" />
            <path d="m465 186 28 1 21 14 10 25-9 24 8 21-17 26-5 30-18 18-18-12-2-28-14-18 7-26-13-16 4-31-10-25 14-20z" />
            <path d="m673 248 22 6 17 19-3 26-18 9-8 31-19 18-16-15 5-31-12-21 12-27z" />
            <path d="m83 60 12-14 28-3 15 9-13 12-24 2z" /><path d="m389 74 15-14 27 3 6 11-18 11z" />
          </g>
          {flights.map((flight) => {
            const point = project(flight.latitude, flight.longitude);
            return (
              <g className="ops-aircraft" key={flight.id} onClick={() => setSelectedFlight(flight)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setSelectedFlight(flight); }} role="button" tabIndex={0} transform={`translate(${point.x} ${point.y})`}>
                <circle className="ops-pulse" r="13" /><text dominantBaseline="central" textAnchor="middle" transform={`rotate(${flight.headingDegrees ?? 0})`}>✈</text>
                <title>{flight.callsign ?? flight.id}{flight.airline ? ` · ${flight.airline}` : ''}</title>
              </g>
            );
          })}
          {selectedPoint && <g className="ops-selected" transform={`translate(${selectedPoint.x} ${selectedPoint.y})`}><circle r="23" /><text y="-19">{selectedFlight?.callsign ?? selectedFlight?.id}</text></g>}
        </svg>
        <div className="ops-map-tools"><button aria-label="Alejar" onClick={() => setZoom((value) => Math.max(1, value - 0.25))} type="button">−</button><button aria-label="Acercar" onClick={() => setZoom((value) => Math.min(2, value + 0.25))} type="button">+</button><span>{Math.round(zoom * 100)}%</span></div>
        <div className="ops-live-count"><i />{flights.length} {flights.length === 1 ? 'AVIÓN' : 'AVIONES'} · {flights.length ? 'EN VUELO' : 'ESPERANDO FEED'}</div>
      </div>
      <div className="ops-map-footer"><span>Fuente: feed de la aerolínea</span><span>No se muestran posiciones simuladas</span></div>
      {selectedFlight && <div className="ops-flight-detail"><strong>{selectedFlight.callsign ?? selectedFlight.id}</strong><span>{selectedFlight.airline ?? 'Aerolínea'}</span>{selectedFlight.origin && selectedFlight.destination && <span>{selectedFlight.origin} → {selectedFlight.destination}</span>}{selectedFlight.altitudeMeters !== null && <span>{Math.round(selectedFlight.altitudeMeters).toLocaleString('es')} m</span>}<button onClick={() => setSelectedFlight(null)} type="button">Cerrar</button></div>}
      <style>{`
        .live-ops-map{overflow:hidden;border:1px solid #18376a;border-radius:11px;background:#091d43;color:#f3f6fc}
        .ops-map-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 14px}
        .ops-map-heading>div:first-child>span{color:#92afd6;font-size:7px;font-weight:850;letter-spacing:.13em}
        .ops-map-heading h3{margin:4px 0 0;font-size:14px}
        .ops-feed-status{display:flex;align-items:center;gap:6px;color:#bdcce2;font-size:8px;text-align:right}
        .ops-heading-actions{display:flex;align-items:center;gap:11px}
        .ops-view-toggle{display:flex;gap:3px;border:1px solid #29374b;border-radius:7px;padding:3px;background:#0a1422}
        .ops-view-toggle button{min-width:28px;border:0;border-radius:5px;padding:5px 7px;background:transparent;color:#96a7bb;font-size:8px;font-weight:850;cursor:pointer}
        .ops-view-toggle button[aria-pressed="true"]{background:#133c50;color:#6de2e1}
        .ops-feed-status i,.ops-live-count i{width:6px;height:6px;border-radius:50%;background:#f47b16}
        .ops-feed-status i.connected{background:#3bd18a;box-shadow:0 0 9px #3bd18a}
        .ops-map-frame{position:relative;overflow:hidden;background:#07101e}
        .ops-map-frame svg{position:relative;z-index:1;display:block;width:100%;height:auto;min-height:195px;transform-origin:center;transition:transform .2s}
        .ops-map-frame.globe-view{display:grid;min-height:440px;place-items:center;background:radial-gradient(ellipse at 50% 48%,#0b2945 0,#07101e 66%)}
        .ops-map-frame.globe-view:before{position:absolute;top:50%;left:50%;width:min(78%,650px);aspect-ratio:1;transform:translate(-50%,-50%);border:1px solid #278ddb88;border-radius:50%;background:radial-gradient(ellipse at 35% 30%,#143c60 0,#081b34 43%,#050c18 78%);box-shadow:inset -35px -4px 55px #02060d,0 0 44px #1675c633;content:""}
        .ops-map-frame.globe-view:after{position:absolute;top:50%;left:50%;width:min(78%,650px);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:repeating-radial-gradient(ellipse at center,transparent 0 27%,#3687c525 27.2% 27.45%,transparent 27.7% 48%),linear-gradient(90deg,transparent 49.7%,#4597d626 49.9% 50.1%,transparent 50.3%);content:"";pointer-events:none}
        .ops-map-frame.globe-view .ops-world-map{width:min(77%,640px);height:min(77vw,530px);min-height:0;aspect-ratio:1;overflow:hidden;border-radius:50%;clip-path:circle(49% at 50% 50%);filter:drop-shadow(14px 10px 18px #0008)}
        .ops-aircraft{cursor:pointer}.ops-aircraft circle{fill:#0866f5;fill-opacity:.2}.ops-aircraft text{fill:#fff;font-size:17px;stroke:#071b43;stroke-width:2px;paint-order:stroke}
        .ops-pulse{animation:opsPulse 2s infinite}@keyframes opsPulse{0%,100%{r:10;fill-opacity:.18}50%{r:16;fill-opacity:.04}}
        .ops-selected circle{fill:none;stroke:#ff8a2a;stroke-width:2}.ops-selected text{fill:#fff;font-size:10px;text-anchor:middle;stroke:#071b43;stroke-width:3px;paint-order:stroke}
        .ops-map-tools{position:absolute;z-index:2;top:9px;left:9px;display:flex;align-items:center;gap:4px}.ops-map-tools button{width:25px;height:25px;border:1px solid #ffffff32;border-radius:6px;background:#101b2b;color:#e7f3ff;font-size:16px;cursor:pointer}.ops-map-tools span{margin-left:3px;color:#d4e0f4;font-size:7px}
        .ops-live-count{position:absolute;bottom:9px;left:9px;display:flex;align-items:center;gap:6px;border:1px solid #ffffff32;border-radius:6px;padding:7px 8px;background:#071b43df;color:white;font-size:7px;font-weight:750}
        .ops-map-footer{display:flex;justify-content:space-between;gap:8px;padding:9px 12px;color:#aebfd7;font-size:7px}
        .ops-flight-detail{display:flex;flex-wrap:wrap;gap:9px;align-items:center;border-top:1px solid #24436f;padding:9px 12px;font-size:8px}.ops-flight-detail span{color:#b6c9e3}.ops-flight-detail button{margin-left:auto;border:0;background:none;color:#ff9b50;cursor:pointer}
        @media(max-width:540px){.ops-map-heading{align-items:flex-start;flex-direction:column}.ops-heading-actions{align-items:flex-start;flex-direction:column}.ops-feed-status{text-align:left}.ops-map-frame svg{min-height:180px}.ops-map-frame.globe-view{min-height:330px}.ops-map-frame.globe-view .ops-world-map{width:90%;height:88vw}.ops-map-frame.globe-view:before,.ops-map-frame.globe-view:after{width:90%}.ops-map-footer{flex-direction:column}}
      `}</style>
    </section>
  );
}
