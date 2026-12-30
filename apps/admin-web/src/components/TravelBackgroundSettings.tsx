import { useEffect, useState, type FormEvent } from 'react';

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

type TravelBackgroundSettingsResponse = {
  enabled: boolean;
  videoUrl: string | null;
};

async function responseMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string; title?: string };
    return body.detail ?? body.title ?? `La API respondió ${response.status}.`;
  } catch {
    return `La API respondió ${response.status}.`;
  }
}

export default function TravelBackgroundSettings() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (previewOnly) {
      setMessage('Vista previa estática: el inicio de sesión y los ajustes compartidos requieren desplegar la API.');
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    Promise.all([
      fetch(`${apiUrl}/api/v1/settings/travel-background`, { signal: controller.signal }),
      fetch(`${apiUrl}/api/v1/admin/session`, {
        credentials: 'include',
        signal: controller.signal,
      }),
    ])
      .then(async ([settingsResponse, sessionResponse]) => {
        if (!settingsResponse.ok) throw new Error(await responseMessage(settingsResponse));
        const settings = (await settingsResponse.json()) as TravelBackgroundSettingsResponse;
        setVideoUrl(settings.videoUrl ?? '');
        setEnabled(settings.enabled);
        if (sessionResponse.ok) setAuthenticated(true);
        else if (sessionResponse.status !== 401) throw new Error(await responseMessage(sessionResponse));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setMessage(error instanceof Error ? error.message : 'No se pudo conectar con la API.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, []);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/session`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setPassword('');
      setAuthenticated(true);
      setMessage('Sesión de administrador iniciada.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${apiUrl}/api/v1/settings/travel-background`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled, videoUrl: videoUrl.trim() || null }),
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setMessage('Fondo actualizado. Los usuarios lo verán al cargar o actualizar la página.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar la configuración.');
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/session`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error(await responseMessage(response));
      setAuthenticated(false);
      setMessage('Sesión cerrada.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo cerrar la sesión.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="background-settings">
      <div className="settings-heading">
        <div>
          <p className="eyebrow">APARIENCIA GLOBAL</p>
          <h2>Video de fondo para todos</h2>
        </div>
        <p>Guarda un enlace directo HTTPS a un video MP4, WebM u OGG. El cambio se comparte con la web de clientes y el panel de administración.</p>
      </div>

      {busy && <p aria-live="polite">Conectando con la API…</p>}
      {!busy && !authenticated && (
        <form className="admin-login" onSubmit={login}>
          <h3>Acceso de administrador</h3>
          <label>
            Usuario
            <input autoComplete="username" onChange={(event) => setUsername(event.target.value)} required value={username} />
          </label>
          <label>
            Contraseña
            <input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} />
          </label>
          <button disabled={busy} type="submit">Iniciar sesión</button>
        </form>
      )}
      {!busy && authenticated && (
        <form className="settings-form" onSubmit={save}>
          <label className="enable-setting">
            <input checked={enabled} onChange={(event) => setEnabled(event.target.checked)} type="checkbox" />
            Activar video de fondo para todos
          </label>
          <label>
            Enlace directo del archivo de video
            <input
              autoComplete="url"
              onChange={(event) => setVideoUrl(event.target.value)}
              placeholder="https://…/travel.mp4"
              type="url"
              value={videoUrl}
            />
          </label>
          <p className="hint">Usa el enlace directo al archivo .mp4, .webm u .ogg, no la página de búsqueda. Los cambios se guardan en la API.</p>
          <div className="form-actions">
            <button disabled={busy} type="submit">Guardar para todos</button>
            <button className="logout" disabled={busy} onClick={logout} type="button">Cerrar sesión</button>
          </div>
        </form>
      )}
      {message && <p aria-live="polite" className="settings-message">{message}</p>}

      <style>{`
        .background-settings { max-width: 1100px; margin: 0 auto; padding: 28px; border: 1px solid #dbe5e1; border-radius: 20px; background: #fff; color: #102a2d; }
        .settings-heading { display: flex; justify-content: space-between; align-items: end; gap: 24px; margin-bottom: 22px; }
        .eyebrow { margin: 0 0 8px; color: #27776b; font-size: 10px; font-weight: 850; letter-spacing: .16em; }
        h2 { margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(25px, 3.5vw, 38px); font-weight: 400; }
        .settings-heading > p { max-width: 440px; margin: 0; color: #62736f; font-size: 13px; line-height: 1.6; }
        .admin-login,.settings-form { display: grid; max-width: 650px; gap: 13px; }
        .admin-login h3 { margin: 0 0 4px; }
        .admin-login label,.settings-form > label:not(.enable-setting) { display: grid; gap: 7px; color: #52677e; font-size: 12px; font-weight: 700; }
        .admin-login input,.settings-form > label:not(.enable-setting) input { min-height: 44px; border: 1px solid #cbd8d1; border-radius: 9px; padding: 0 12px; color: #102a2d; font: inherit; }
        .enable-setting { display: flex; gap: 9px; align-items: center; font-size: 13px; font-weight: 750; }
        button { width: fit-content; min-height: 42px; border: 0; border-radius: 9px; padding: 0 16px; background: #27776b; color: white; font: inherit; font-size: 12px; font-weight: 800; cursor: pointer; }
        button:disabled { cursor: wait; opacity: .6; }
        .form-actions { display: flex; gap: 10px; align-items: center; }
        .logout { background: #e8efeb; color: #294b43; }
        .hint,.settings-message { margin: 0; color: #62736f; font-size: 12px; line-height: 1.6; }
        .settings-message { margin-top: 14px; color: #27776b; }
        @media (max-width: 650px) { .background-settings { padding: 20px; } .settings-heading { align-items: flex-start; flex-direction: column; } }
      `}</style>
    </section>
  );
}
