import type { VercelRequest, VercelResponse } from '@vercel/node';
import { fetchSujalaSnapshot } from './_lib/sujalaClient.js';

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
  try {
    const data = await fetchSujalaSnapshot();
    return res.status(200).json({
      ok: true,
      source: 'SUJALA-III LRI / KAPC (Govt. of Karnataka)',
      ...data,
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      error: err instanceof Error ? err.message : 'SUJALA-III endpoint unreachable',
    });
  }
}
