import { useEffect, useState } from 'react';

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

type TravelBackgroundSettings = {
  enabled: boolean;
  videoUrl: string | null;
};

export default function HeroBackground() {
  const [settings, setSettings] = useState<TravelBackgroundSettings | null>(null);

  useEffect(() => {
    if (previewOnly) return;
    const controller = new AbortController();
    fetch(`${apiUrl}/api/v1/settings/travel-background`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Background settings returned HTTP ${response.status}.`);
        setSettings((await response.json()) as TravelBackgroundSettings);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error('Unable to load shared travel background.', error);
      });
    return () => controller.abort();
  }, []);

  if (!settings?.enabled || !settings.videoUrl) return null;
  return (
    <video
      aria-hidden="true"
      autoPlay
      className="background-video"
      loop
      muted
      playsInline
      src={settings.videoUrl}
    />
  );
}
