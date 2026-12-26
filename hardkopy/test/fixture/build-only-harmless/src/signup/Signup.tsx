import { useEffect, useState } from 'react';

// a browser never runs these imports, and keeps the address that the HTML has
const [route, help] = import.meta.env.SSR
  ? await Promise.all([import('#hardkopy/build-library/route.ts'), import('./help/index.tsx')])
  : [];

export function Signup() {
  const [clicks, setClicks] = useState(0);
  const [news, setNews] = useState('');
  useEffect(() => {
    const worker = new Worker(new URL('./count.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => setNews(String(data));
    return () => worker.terminate();
  }, []);
  return (
    <>
      <button type="button" onClick={() => setClicks(clicks + 1)}>
        Sign up {clicks}
      </button>
      <a href={help && route?.routeTo(help.src)} suppressHydrationWarning>
        Help
      </a>
      <output>{news}</output>
    </>
  );
}
