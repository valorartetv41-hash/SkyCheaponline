import { useState, type FormEvent } from 'react';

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

type SearchResponse = {
  offers?: FlightOffer[];
  detail?: string;
  title?: string;
};

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function FlightSearch() {
  const [origin, setOrigin] = useState('BCN');
  const [destination, setDestination] = useState('MAD');
  const [departureDate, setDepartureDate] = useState(tomorrow);
  const [adults, setAdults] = useState(1);
  const [offers, setOffers] = useState<FlightOffer[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewOnly) {
      setMessage('Vista previa: la búsqueda en tiempo real estará disponible cuando se despliegue la API.');
      return;
    }
    setLoading(true);
    setMessage('');
    setOffers([]);

    const query = new URLSearchParams({
      origin,
      destination,
      departureDate,
      adults: String(adults),
    });

    try {
      const response = await fetch(`${apiUrl}/api/v1/flights/search?${query}`);
      const result = (await response.json()) as SearchResponse;
      if (!response.ok) {
        throw new Error(result.detail ?? result.title ?? 'No se pudo buscar vuelos.');
      }
      setOffers(result.offers ?? []);
      if (!result.offers?.length) setMessage('No se encontraron vuelos para esta ruta y fecha.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo conectar con la API.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flight-search">
      <form onSubmit={search} className="search-form">
        <label>
          <span>Origen · código IATA</span>
          <input
            aria-label="Aeropuerto de origen"
            autoComplete="off"
            maxLength={3}
            minLength={3}
            onChange={(event) => setOrigin(event.target.value.toUpperCase())}
            pattern="[A-Za-z]{3}"
            required
            value={origin}
          />
        </label>
        <label>
          <span>Destino · código IATA</span>
          <input
            aria-label="Aeropuerto de destino"
            autoComplete="off"
            maxLength={3}
            minLength={3}
            onChange={(event) => setDestination(event.target.value.toUpperCase())}
            pattern="[A-Za-z]{3}"
            required
            value={destination}
          />
        </label>
        <label>
          <span>Salida</span>
          <input
            aria-label="Fecha de salida"
            min={tomorrow()}
            onChange={(event) => setDepartureDate(event.target.value)}
            required
            type="date"
            value={departureDate}
          />
        </label>
        <label>
          <span>Pasajeros</span>
          <select
            aria-label="Número de pasajeros"
            onChange={(event) => setAdults(Number(event.target.value))}
            value={adults}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
              <option key={count} value={count}>{count} {count === 1 ? 'adulto' : 'adultos'}</option>
            ))}
          </select>
        </label>
        <button disabled={loading} type="submit">
          {loading ? 'Buscando…' : 'Buscar vuelos'}
        </button>
      </form>

      <div aria-live="polite" className="search-results">
        {message && <p className="search-message">{message}</p>}
        {offers.map((offer) => (
          <article className="offer" key={offer.providerOfferId}>
            <div>
              <strong>{offer.origin} <span aria-hidden="true">→</span> {offer.destination}</strong>
              <span className="airline">{offer.airline} · {offer.provider}</span>
              <span className="times">{formatDate(offer.departure)} — {formatDate(offer.arrival)}</span>
            </div>
            <strong className="price">
              {new Intl.NumberFormat('es', { style: 'currency', currency: offer.currency })
                .format(offer.totalPrice)}
            </strong>
          </article>
        ))}
      </div>

      <style>{`
        .flight-search { width: min(1120px, 100%); margin: 0 auto; padding: 22px; border: 1px solid #dbeafe; border-radius: 22px; background: #fff; color: #102a43; box-shadow: 0 24px 70px #031b3533; }
        .search-form { display: grid; grid-template-columns: repeat(4, minmax(120px, 1fr)) auto; gap: 12px; align-items: end; }
        label { display: grid; gap: 8px; }
        label span { color: #52677e; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; }
        input, select { width: 100%; min-height: 48px; border: 1px solid #cbd8e5; border-radius: 11px; padding: 0 12px; color: #102a43; background: #fff; font: inherit; font-weight: 650; }
        button { min-height: 48px; border: 0; border-radius: 11px; padding: 0 20px; background: #087fbd; color: #fff; font: inherit; font-weight: 800; cursor: pointer; }
        button:disabled { opacity: .65; cursor: wait; }
        .search-results { display: grid; gap: 10px; margin-top: 14px; }
        .search-message { margin: 8px 0 0; color: #9a3412; font-size: 14px; }
        .offer { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 15px; border: 1px solid #e2eaf2; border-radius: 14px; }
        .offer > div { display: grid; gap: 5px; }
        .airline, .times { color: #52677e; font-size: 13px; }
        .price { color: #075985; white-space: nowrap; }
        @media (max-width: 800px) { .search-form { grid-template-columns: repeat(2, minmax(0, 1fr)); } .search-form button { grid-column: 1 / -1; } }
        @media (max-width: 480px) { .search-form { grid-template-columns: 1fr; } .flight-search { padding: 14px; } }
      `}</style>
    </div>
  );
}
