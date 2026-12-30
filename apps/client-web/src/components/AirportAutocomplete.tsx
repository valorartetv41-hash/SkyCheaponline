import { useEffect, useState } from 'react';

export type Airport = {
  iataCode: string;
  name: string;
  city: string | null;
  countryCode: string | null;
  latitude: number | null;
  longitude: number | null;
};

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

const popularAirports: Airport[] = [
  { iataCode: 'MAD', name: 'Adolfo Suárez Madrid-Barajas', city: 'Madrid', countryCode: 'ES', latitude: 40.47, longitude: -3.56 },
  { iataCode: 'BCN', name: 'Barcelona-El Prat', city: 'Barcelona', countryCode: 'ES', latitude: 41.30, longitude: 2.08 },
  { iataCode: 'LIS', name: 'Humberto Delgado', city: 'Lisboa', countryCode: 'PT', latitude: 38.77, longitude: -9.13 },
  { iataCode: 'CDG', name: 'Charles de Gaulle', city: 'París', countryCode: 'FR', latitude: 49.01, longitude: 2.55 },
  { iataCode: 'ORY', name: 'Orly', city: 'París', countryCode: 'FR', latitude: 48.73, longitude: 2.36 },
  { iataCode: 'FRA', name: 'Frankfurt Airport', city: 'Fráncfort', countryCode: 'DE', latitude: 50.03, longitude: 8.57 },
  { iataCode: 'LHR', name: 'Heathrow', city: 'Londres', countryCode: 'GB', latitude: 51.47, longitude: -0.45 },
  { iataCode: 'LGW', name: 'Gatwick', city: 'Londres', countryCode: 'GB', latitude: 51.15, longitude: -0.19 },
  { iataCode: 'JFK', name: 'John F. Kennedy International', city: 'Nueva York', countryCode: 'US', latitude: 40.64, longitude: -73.78 },
  { iataCode: 'EWR', name: 'Newark Liberty International', city: 'Nueva York', countryCode: 'US', latitude: 40.69, longitude: -74.17 },
  { iataCode: 'DXB', name: 'Dubai International', city: 'Dubái', countryCode: 'AE', latitude: 25.25, longitude: 55.36 },
  { iataCode: 'FCO', name: 'Leonardo da Vinci–Fiumicino', city: 'Roma', countryCode: 'IT', latitude: 41.80, longitude: 12.24 },
  { iataCode: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Ámsterdam', countryCode: 'NL', latitude: 52.31, longitude: 4.76 },
  { iataCode: 'IST', name: 'Istanbul Airport', city: 'Estambul', countryCode: 'TR', latitude: 41.28, longitude: 28.73 },
  { iataCode: 'HND', name: 'Haneda Airport', city: 'Tokio', countryCode: 'JP', latitude: 35.55, longitude: 139.78 },
  { iataCode: 'SIN', name: 'Changi Airport', city: 'Singapur', countryCode: 'SG', latitude: 1.36, longitude: 103.99 },
  { iataCode: 'GRU', name: 'São Paulo/Guarulhos International', city: 'São Paulo', countryCode: 'BR', latitude: -23.43, longitude: -46.47 },
  { iataCode: 'MEX', name: 'Mexico City International', city: 'Ciudad de México', countryCode: 'MX', latitude: 19.44, longitude: -99.07 },
  { iataCode: 'JTR', name: 'Santorini International Airport', city: 'Santorini', countryCode: 'GR', latitude: 36.4, longitude: 25.48 },
  { iataCode: 'RAK', name: 'Marrakesh Menara Airport', city: 'Marrakech', countryCode: 'MA', latitude: 31.61, longitude: -8.04 },
  { iataCode: 'ATH', name: 'Athens International Airport', city: 'Atenas', countryCode: 'GR', latitude: 37.94, longitude: 23.94 },
  { iataCode: 'YYZ', name: 'Toronto Pearson International', city: 'Toronto', countryCode: 'CA', latitude: 43.68, longitude: -79.63 },
  { iataCode: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sídney', countryCode: 'AU', latitude: -33.95, longitude: 151.18 },
];

type Props = {
  label: string;
  value: string;
  onSelect: (airport: Airport | null) => void;
};

export default function AirportAutocomplete({ label, value, onSelect }: Props) {
  const selected = popularAirports.find((airport) => airport.iataCode === value);
  const [input, setInput] = useState(selected ? `${selected.city} · ${selected.iataCode}` : value);
  const [suggestions, setSuggestions] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [catalogNotice, setCatalogNotice] = useState('');

  useEffect(() => {
    if (!value) return;
    const known = popularAirports.find((airport) => airport.iataCode === value);
    if (known) setInput(`${known.city} · ${known.iataCode}`);
  }, [value]);

  useEffect(() => {
    const query = input.trim();
    if (query.length < 2) {
      setSuggestions([]);
      setCatalogNotice('');
      return;
    }

    const matchingPopular = popularAirports.filter((airport) =>
      `${airport.iataCode} ${airport.city} ${airport.name}`.toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es')));
    if (previewOnly) {
      setSuggestions(matchingPopular.slice(0, 8));
      setCatalogNotice('Vista previa: el catálogo completo se carga al conectar la API.');
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`${apiUrl}/api/v1/airports/search?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const result = await response.json() as { airports?: Airport[]; detail?: string };
        if (!response.ok) {
          setSuggestions(matchingPopular.slice(0, 8));
          setCatalogNotice(response.status === 503
            ? 'Conecta Duffel para buscar en el catálogo completo de aeropuertos.'
            : result.detail ?? 'No se pudo consultar el catálogo de aeropuertos.');
        } else {
          const airports = result.airports ?? [];
          setSuggestions(airports.length ? airports : matchingPopular.slice(0, 8));
          setCatalogNotice(airports.length ? '' : 'No se encontraron coincidencias para esta búsqueda.');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Unable to search airport directory.', error);
          setSuggestions(matchingPopular.slice(0, 8));
          setCatalogNotice('No se pudo conectar con el catálogo de aeropuertos.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [input]);

  function choose(airport: Airport) {
    onSelect(airport);
    setInput(`${airport.city ?? airport.name} · ${airport.iataCode}`);
    setSuggestions([]);
    setOpen(false);
  }

  return (
    <label className="airport-field">
      <span>{label}</span>
      <div className="airport-input-wrap">
        <input
          aria-autocomplete="list"
          aria-expanded={open && suggestions.length > 0}
          autoComplete="off"
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onChange={(event) => {
            onSelect(null);
            setInput(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Ciudad, aeropuerto o código"
          role="combobox"
          value={input}
        />
        {loading && <span className="airport-spinner" aria-label="Buscando aeropuertos" />}
        {open && suggestions.length > 0 && (
          <div className="airport-options" role="listbox">
            {suggestions.map((airport) => (
              <button className="airport-option" key={airport.iataCode} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(airport)} type="button">
                <span className="airport-code">{airport.iataCode}</span>
                <span className="airport-name"><strong>{airport.city ?? airport.name}</strong><small>{airport.name}{airport.countryCode ? ` · ${airport.countryCode}` : ''}</small></span>
              </button>
            ))}
          </div>
        )}
      </div>
      {catalogNotice && <small className="airport-notice">{catalogNotice}</small>}
      <style>{`
        .airport-field{position:relative;display:grid;gap:7px;color:#8e9aab;font-size:10px;font-weight:750}
        .airport-input-wrap{position:relative}
        .airport-input-wrap input{width:100%;min-height:45px;border:1px solid #283142;border-radius:11px;padding:0 13px;background:#101722;color:#eef3fc;font:inherit;font-size:13px}
        .airport-input-wrap input:focus{outline:2px solid #3a9cf2;outline-offset:1px}
        .airport-options{position:absolute;z-index:12;top:calc(100% + 5px);right:0;left:0;overflow:hidden;border:1px solid #2b3547;border-radius:11px;background:#111a27;box-shadow:0 16px 40px #0008}
        .airport-option{display:flex;width:100%;align-items:center;gap:10px;border:0;border-bottom:1px solid #ffffff0c;padding:10px;background:transparent;color:#f3f6fc;text-align:left;cursor:pointer}
        .airport-option:hover{background:#1c2b3f}
        .airport-code{display:grid;width:39px;height:34px;flex:none;place-items:center;border:1px solid #23517b;border-radius:7px;background:#10283f;color:#6ccbf3;font-size:11px;font-weight:850}
        .airport-name{display:grid;gap:3px;min-width:0}.airport-name strong{overflow:hidden;font-size:11px;text-overflow:ellipsis;white-space:nowrap}.airport-name small{overflow:hidden;color:#8d9aab;font-size:9px;text-overflow:ellipsis;white-space:nowrap}
        .airport-spinner{position:absolute;top:14px;right:13px;width:15px;height:15px;border:2px solid #ffffff38;border-top-color:#56c9e8;border-radius:50%;animation:airport-spin .7s linear infinite}
        .airport-notice{color:#adbacb;font-size:9px;line-height:1.4}
        @keyframes airport-spin{to{transform:rotate(360deg)}}
      `}</style>
    </label>
  );
}
