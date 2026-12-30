import { useMemo, useState, type FormEvent } from 'react';
import AirportAutocomplete, { type Airport } from './AirportAutocomplete';

type FlightOffer = {
  provider: string;
  providerOfferId: string;
  airline: string;
  origin: string;
  destination: string;
  departure: string;
  arrival: string;
  totalPrice: number;
  currency: string;
};

type SearchResponse = { offers?: FlightOffer[]; detail?: string; title?: string };

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function project(latitude: number | null, longitude: number | null) {
  if (latitude === null || longitude === null) return null;
  return { x: ((longitude + 180) / 360) * 900, y: ((85 - latitude) / 170) * 400 };
}

function airlineColor(name: string) {
  const palette = ['#42d6d0', '#f6c453', '#a77bff', '#ff6b8d', '#55a8ff', '#f28b4b'];
  return palette[[...name].reduce((hash, character) => hash + character.charCodeAt(0), 0) % palette.length];
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export default function RouteSimulator() {
  const [origin, setOrigin] = useState<Airport | null>({
    iataCode: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid', countryCode: 'ES', latitude: 40.47, longitude: -3.56,
  });
  const [destination, setDestination] = useState<Airport | null>({
    iataCode: 'BCN', name: 'Barcelona-El Prat', city: 'Barcelona', countryCode: 'ES', latitude: 41.3, longitude: 2.08,
  });
  const [departureDate, setDepartureDate] = useState(tomorrow);
  const [adults, setAdults] = useState(1);
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const start = project(origin?.latitude ?? null, origin?.longitude ?? null);
  const end = project(destination?.latitude ?? null, destination?.longitude ?? null);
  const routePath = start && end
    ? `M${start.x} ${start.y} Q${(start.x + end.x) / 2} ${Math.max(26, Math.min(start.y, end.y) - Math.max(34, Math.abs(start.x - end.x) * .12))} ${end.x} ${end.y}`
    : '';
  const distance = useMemo(() => {
    if (origin?.latitude == null || origin.longitude == null || destination?.latitude == null || destination.longitude == null) return null;
    const radians = (degrees: number) => degrees * Math.PI / 180;
    const latDelta = radians(destination.latitude - origin.latitude);
    const lonDelta = radians(destination.longitude - origin.longitude);
    const haversine = Math.sin(latDelta / 2) ** 2
      + Math.cos(radians(origin.latitude)) * Math.cos(radians(destination.latitude)) * Math.sin(lonDelta / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine)));
  }, [origin, destination]);

  function swapAirports() {
    setOrigin(destination);
    setDestination(origin);
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOffers([]);
    setMessage('');
    if (!origin || !destination) {
      setMessage('Selecciona aeropuertos de la lista de sugerencias para confirmar sus códigos IATA.');
      return;
    }
    if (origin.iataCode === destination.iataCode) {
      setMessage('El aeropuerto de destino debe ser distinto del origen.');
      return;
    }
    if (previewOnly) {
      setMessage('La simulación de ruta está activa. Para obtener tarifas de todas las aerolíneas, conecta la API y Duffel.');
      return;
    }

    setLoading(true);
    try {
      const query = new URLSearchParams({
        origin: origin.iataCode,
        destination: destination.iataCode,
        departureDate,
        adults: String(adults),
      });
      const response = await fetch(`${apiUrl}/api/v1/flights/search?${query}`);
      const result = await response.json() as SearchResponse;
      if (!response.ok) throw new Error(result.detail ?? result.title ?? 'No se pudo buscar vuelos.');
      const allOffers = result.offers ?? [];
      setOffers(allOffers);
      if (!allOffers.length) setMessage('No se encontraron ofertas para esta ruta y fecha.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo conectar con la API de vuelos.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="route-simulator" aria-label="Planificador y simulador de rutas">
      <div className="simulator-main">
        <div className="simulator-map">
          <div className="map-map-caption"><span>VISTA DE RUTA</span><span className="map-2d-tag">2D</span></div>
          <svg aria-label="Mapa de la ruta seleccionada" role="img" viewBox="0 0 900 400">
            <defs>
              <pattern height="40" id="route-grid" patternUnits="userSpaceOnUse" width="60">
                <path d="M60 0H0V40" fill="none" stroke="#3b6295" strokeOpacity=".18" />
              </pattern>
            </defs>
            <rect fill="#080e18" height="400" width="900" />
            <rect fill="url(#route-grid)" height="400" width="900" />
            <g fill="#101e32" stroke="#1978cb" strokeOpacity=".72" strokeWidth="1.2">
              <path d="m62 88 33-26 50-9 23 13 44-4 20 13 37-1 18 20-20 13-34-2-15 18-31 1-11 22-26 7-13 26-22 4-14-18-25-5-6-25-24-7-6-23-20-8z" />
              <path d="m239 202 22 10 16 23-4 26-14 18-5 34-18 27-6 29-15 17-17-9 4-29-13-18 6-29-10-21 8-31 20-18 6-31z" />
              <path d="m411 81 25-13 36 4 23-11 30 8 28-7 35 15 38-1 24 12 44-2 35 14 40-2 37 15 5 17-32 10-25 17-27-1-25 18-22-5-19 19-30-2-21 16-24 0-17 18-21-6-8-26-24-3-10-20-27-4-13-25-23-7-5-28-24-16z" />
              <path d="m465 186 28 1 21 14 10 25-9 24 8 21-17 26-5 30-18 18-18-12-2-28-14-18 7-26-13-16 4-31-10-25 14-20z" />
              <path d="m673 248 22 6 17 19-3 26-18 9-8 31-19 18-16-15 5-31-12-21 12-27z" />
            </g>
            {routePath && <path d={routePath} fill="none" id="customer-route-path" stroke="#34c8d6" strokeDasharray="8 8" strokeOpacity=".75" strokeWidth="2.5" />}
            {start && <g transform={`translate(${start.x} ${start.y})`}><circle fill="#2bd8c8" fillOpacity=".18" r="13" /><circle fill="#55edda" r="4" /><text fill="#ecfffc" fontSize="10" fontWeight="800" x="12" y="-10">{origin?.iataCode}</text></g>}
            {end && <g transform={`translate(${end.x} ${end.y})`}><circle fill="#ffb454" fillOpacity=".2" r="13" /><circle fill="#ffb454" r="4" /><text fill="#fff6ea" fontSize="10" fontWeight="800" x="12" y="-10">{destination?.iataCode}</text></g>}
            {routePath && (offers.length ? offers.slice(0, 8) : [{ providerOfferId: 'planned', airline: 'Ruta planificada' }]).map((offer, index) => (
              <g key={offer.providerOfferId}>
                <animateMotion begin={`${index * -.95}s`} dur={`${7 + index * .4}s`} repeatCount="indefinite" rotate="auto">
                  <mpath href="#customer-route-path" />
                </animateMotion>
                <circle fill={airlineColor(offer.airline)} fillOpacity=".18" r="13" />
                <text fill={airlineColor(offer.airline)} fontSize="18" textAnchor="middle" x="0" y="6">✈</text>
              </g>
            ))}
          </svg>
          <div className="map-route-footer">
            <span><i className="origin-dot" />{origin?.city ?? origin?.iataCode ?? 'Origen pendiente'}</span>
            <strong>{distance === null ? 'Selecciona dos aeropuertos' : `${distance.toLocaleString('es')} km aprox.`}</strong>
            <span><i className="destination-dot" />{destination?.city ?? destination?.iataCode ?? 'Destino pendiente'}</span>
          </div>
        </div>

        <form className="simulator-form" onSubmit={search}>
          <div className="simulator-heading">
            <div><span>PLANIFICADOR DE VIAJE</span><h3>Traza tu recorrido</h3></div>
            <span className="simulation-tag"><i /> SIMULACIÓN</span>
          </div>
          <div className="airport-fields">
            <AirportAutocomplete label="Desde" value={origin?.iataCode ?? ''} onSelect={setOrigin} />
            <button className="route-swap" aria-label="Intercambiar origen y destino" onClick={swapAirports} type="button">↕</button>
            <AirportAutocomplete label="Hasta" value={destination?.iataCode ?? ''} onSelect={setDestination} />
          </div>
          <div className="trip-fields">
            <label><span>Fecha de salida</span><input min={tomorrow()} onChange={(event) => setDepartureDate(event.target.value)} required type="date" value={departureDate} /></label>
            <label><span>Pasajeros</span><select onChange={(event) => setAdults(Number(event.target.value))} value={adults}>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => <option key={count} value={count}>{count} {count === 1 ? 'adulto' : 'adultos'}</option>)}</select></label>
          </div>
          <button className="search-all" disabled={loading} type="submit">{loading ? 'Buscando opciones…' : 'Buscar todas las aerolíneas'} <span>↗</span></button>
          <p className="simulator-disclaimer">La ruta es orientativa. Horarios, tarifas y compañías se muestran solo cuando llegan ofertas del proveedor conectado.</p>
        </form>
      </div>

      <div className="route-results" aria-live="polite">
        <div className="results-heading"><div><span>RESULTADOS</span><h3>Opciones de vuelo</h3></div>{offers.length > 0 && <span className="offer-count">{offers.length} opciones · todas las aerolíneas</span>}</div>
        {message && <p className="route-message">{message}</p>}
        {offers.map((offer) => (
          <article className="route-offer" key={offer.providerOfferId}>
            <i style={{ background: airlineColor(offer.airline) }} />
            <div className="offer-info"><strong>{offer.airline}</strong><span>{offer.origin} → {offer.destination} · {offer.provider}</span><small>{formatTime(offer.departure)} — {formatTime(offer.arrival)}</small></div>
            <strong className="offer-price">{new Intl.NumberFormat('es', { style: 'currency', currency: offer.currency }).format(offer.totalPrice)}</strong>
          </article>
        ))}
        {!offers.length && !message && <div className="empty-results"><span>✈</span><p>Elige origen y destino para visualizar la ruta. Después podrás consultar vuelos de todas las aerolíneas.</p></div>}
      </div>

      <style>{`
        .route-simulator{overflow:hidden;border:1px solid #202b3d;border-radius:18px;background:#0d1420;color:#f2f5fa}
        .simulator-main{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(310px,.8fr);gap:16px;padding:15px}
        .simulator-map{position:relative;overflow:hidden;min-width:0;min-height:330px;border:1px solid #1d2b3f;border-radius:13px;background:#080e18}
        .simulator-map svg{position:absolute;inset:0;width:100%;height:100%;min-height:330px}
        .map-map-caption{position:absolute;z-index:1;top:13px;left:14px;display:flex;align-items:center;gap:8px;color:#8e9eb2;font-size:8px;font-weight:850;letter-spacing:.12em}
        .map-2d-tag{border:1px solid #294866;border-radius:4px;padding:3px 5px;color:#53d7e5}
        .map-route-footer{position:absolute;right:10px;bottom:10px;left:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;border:1px solid #ffffff1c;border-radius:9px;padding:10px;background:#080e18e8;font-size:9px}
        .map-route-footer span{display:flex;align-items:center;gap:6px;color:#c4cfde}.map-route-footer strong{color:#f4f6fa;font-size:9px}.map-route-footer i{width:7px;height:7px;border-radius:50%}.origin-dot{background:#55edda}.destination-dot{background:#ffb454}
        .simulator-form{display:grid;align-content:start;gap:14px;padding:5px}
        .simulator-heading{display:flex;justify-content:space-between;align-items:center;gap:8px}
        .simulator-heading>div>span,.results-heading>div>span{color:#7f91a7;font-size:8px;font-weight:850;letter-spacing:.14em}
        .simulator-heading h3,.results-heading h3{margin:5px 0 0;color:#f2f5fa;font-size:18px;letter-spacing:-.03em}
        .simulation-tag{display:flex;align-items:center;gap:6px;border:1px solid #4b3b29;border-radius:20px;padding:6px 9px;color:#ffc17a;font-size:8px;font-weight:800;letter-spacing:.08em}
        .simulation-tag i{width:6px;height:6px;border-radius:50%;background:#ffac58}
        .airport-fields{position:relative;display:grid;gap:10px}
        .route-swap{position:absolute;z-index:2;top:48px;right:13px;display:grid;width:26px;height:26px;place-items:center;border:1px solid #2b3547;border-radius:7px;background:#131e2c;color:#65d8d7;cursor:pointer}
        .trip-fields{display:grid;grid-template-columns:1.1fr .9fr;gap:9px}
        .trip-fields label{display:grid;gap:7px;color:#8e9aab;font-size:10px;font-weight:750}
        .trip-fields input,.trip-fields select{width:100%;min-height:42px;border:1px solid #283142;border-radius:10px;padding:0 10px;background:#101722;color:#eef3fc;font:inherit;font-size:11px}
        .search-all{display:flex;min-height:45px;justify-content:center;align-items:center;gap:12px;border:0;border-radius:10px;background:linear-gradient(100deg,#087bf4,#0aaeb5);color:#fff;font:inherit;font-size:11px;font-weight:800;cursor:pointer}
        .search-all:disabled{opacity:.65;cursor:wait}
        .simulator-disclaimer{margin:0;color:#8492a5;font-size:9px;line-height:1.55}
        .route-results{border-top:1px solid #202b3d;padding:14px 17px 16px}
        .results-heading{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
        .results-heading h3{font-size:15px}.offer-count{color:#5bd4c5;font-size:9px;font-weight:750}
        .route-offer{display:flex;align-items:center;gap:11px;border-top:1px solid #ffffff10;padding:11px 2px}
        .route-offer>i{width:8px;height:34px;flex:none;border-radius:6px;box-shadow:0 0 16px currentColor}
        .offer-info{display:grid;gap:4px;min-width:0}.offer-info strong{font-size:11px}.offer-info span,.offer-info small{overflow:hidden;color:#a0aec0;font-size:9px;text-overflow:ellipsis;white-space:nowrap}
        .offer-price{margin-left:auto;color:#f4f7fb;font-size:12px;white-space:nowrap}
        .empty-results{display:flex;align-items:center;gap:12px;border-top:1px solid #ffffff10;padding:12px 0;color:#97a5b8}.empty-results>span{display:grid;width:34px;height:34px;flex:none;place-items:center;border:1px solid #2a4058;border-radius:9px;color:#62d4da}.empty-results p{max-width:580px;margin:0;font-size:10px;line-height:1.55}
        .route-message{margin:0;border:1px solid #443a2b;border-radius:9px;padding:10px;background:#211b15;color:#f0c98b;font-size:10px;line-height:1.5}
        @media(max-width:900px){.simulator-main{grid-template-columns:1fr}.simulator-map{min-height:270px}.simulator-map svg{min-height:270px}.simulator-form{padding:5px 3px}}
        @media(max-width:540px){.simulator-main{gap:11px;padding:10px}.simulator-map,.simulator-map svg{min-height:230px}.map-route-footer{flex-wrap:wrap;justify-content:center}.map-route-footer strong{order:3;width:100%;text-align:center}.trip-fields{grid-template-columns:1fr 1fr}.simulator-heading{align-items:flex-start;flex-direction:column}.route-results{padding:12px}.offer-price{font-size:10px}}
      `}</style>
    </section>
  );
}
