import { useEffect, useState } from 'react';

export type FileStatus = 'checking' | 'available' | 'missing';

/**
 * Checks once whether a static file is really served with the expected type.
 * Dev servers and SPA hosts often answer missing files with index.html and a
 * 200 status, so the content type is checked rather than the status alone.
 */
export function useFileAvailable(url: string, expectedType: string): FileStatus {
  const [status, setStatus] = useState<FileStatus>('checking');

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { method: 'HEAD', signal: controller.signal })
      .then((response) => {
        const type = response.headers.get('content-type') ?? '';
        setStatus(response.ok && type.includes(expectedType) ? 'available' : 'missing');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('missing');
      });
    return () => controller.abort();
  }, [url, expectedType]);

  return status;
}
