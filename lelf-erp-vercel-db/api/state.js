// LELF ERP — Cloud Sync backend
//
// One tiny endpoint, one JSON document. GET returns the app's saved state
// (or an empty object if nothing has been saved yet). POST overwrites it with
// whatever the app sends. That's the whole "database" — a single small file
// living in your project's own Vercel Blob store.
//
// Protection: every request must include the same passcode you set as the
// LELF_PASSCODE environment variable (Vercel dashboard -> Settings ->
// Environment Variables), sent by the app as the "x-lelf-passcode" header.
// This is intentionally simple — one shared passcode, not per-user accounts —
// because this app is built for one person or a small team sharing one
// dataset, not a multi-tenant product. Anyone with the passcode can read and
// overwrite the data, so treat it like a real password: long, unique, not
// reused from somewhere else.
//
// Storage: a single blob at a fixed path ("lelf-erp/state.json") in a Private
// Vercel Blob store connected to this project. Private access means the blob
// can only be fetched through this function (with the @vercel/blob SDK,
// using credentials Vercel injects automatically) — never via a public URL.

import { put, get } from '@vercel/blob';

const BLOB_PATH = 'lelf-erp/state.json';

export default async function handler(req, res) {
  const expected = process.env.LELF_PASSCODE;

  if (!expected) {
    // Fails loudly rather than silently allowing unauthenticated access —
    // if you forgot to set the env var, nobody should be able to read/write.
    res.status(500).json({ error: 'Server is missing the LELF_PASSCODE environment variable. Set it in Vercel -> Settings -> Environment Variables, then redeploy.' });
    return;
  }

  const provided = req.headers['x-lelf-passcode'];
  if (!provided || provided !== expected) {
    res.status(401).json({ error: 'Wrong or missing passcode.' });
    return;
  }

  try {
    if (req.method === 'GET') {
      const result = await get(BLOB_PATH, { access: 'private', useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) {
        // Nothing saved yet — a brand new deployment. Not an error.
        res.status(200).json({ payload: null });
        return;
      }
      const text = await new Response(result.stream).text();
      let payload;
      try {
        payload = JSON.parse(text);
      } catch (e) {
        res.status(500).json({ error: 'Stored data is not valid JSON — this should not normally happen.' });
        return;
      }
      res.status(200).json({ payload });
      return;
    }

    if (req.method === 'POST') {
      const body = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');
      if (!body || typeof body !== 'object' || !Array.isArray(body.companies) || !Array.isArray(body.pools)) {
        res.status(400).json({ error: 'Payload is missing the expected companies/pools arrays.' });
        return;
      }
      await put(BLOB_PATH, JSON.stringify(body), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
      res.status(200).json({ ok: true });
      return;
    }

    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Unexpected server error — check the Vercel function logs for details.' });
  }
}
