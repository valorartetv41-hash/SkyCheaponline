import { useEffect, useState } from 'react';

const apiUrl = import.meta.env.PUBLIC_API_URL ?? 'http://localhost:5096';
const previewOnly = import.meta.env.PUBLIC_PREVIEW_ONLY === 'true';

type TravelBackgroundSettings = {
  enabled: boolean;
  videoUrl: string | null;
};

export default function AdminHeroBackground() {
  const [videoUrl, setVideoUrl] = useState('');

  useEffect(() => {
    if (previewOnly) return;
    const controller = new AbortController();
    fetch(`${apiUrl}/api/v1/settings/travel-background`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Background settings returned HTTP ${response.status}.`);
        const settings = (await response.json()) as TravelBackgroundSettings;
        if (settings.enabled && settings.videoUrl) setVideoUrl(settings.videoUrl);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.error('Unable to load shared travel background.', error);
      });
    return () => controller.abort();
  }, []);

  return videoUrl ? (
    <video
      aria-hidden="true"
      autoPlay
      className="admin-background-video"
      loop
      muted
      playsInline
      src={videoUrl}
    />
  ) : null;
}
