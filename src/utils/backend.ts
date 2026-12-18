import { useEffect, useState } from 'react';

// Static deployments never send document text to an unverified API.
let availability: Promise<boolean> | undefined;
export function useModelService() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (location.hostname.endsWith('.github.io')) return;
    let active = true;
    availability ??= fetch('/api/capabilities', {cache:'no-store', signal: AbortSignal.timeout(4500)})
      .then(async r => r.ok && r.headers.get('content-type')?.includes('application/json')
        && (await r.json()).model === true)
      .then(Boolean).catch(() => false);
    availability.then(value => { if (active) setReady(value); });
    return () => { active = false; };
  }, []);
  return ready;
}

export async function modelResponse(response: Response): Promise<unknown> {
  if (response.headers.get('content-type')?.includes('application/json')) {
    try {
      const data = await response.json();
      if (data && typeof data === 'object') return data;
    } catch { /* Show the same hint for invalid and missing responses. */ }
  }
  throw new Error('暂时无法连接 AI 服务。请检查服务配置，或继续手动阅读与写作。');
}
