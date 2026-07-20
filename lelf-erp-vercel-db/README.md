# LELF ERP — Vercel-hosted Cloud Sync

This is LELF ERP with its own tiny backend instead of Firebase: a serverless
API route (`/api/state.js`) backed by a free [Vercel Blob](https://vercel.com/storage/blob)
store. Everything — the app, the API, and the database connection — lives
inside one Vercel project. No separate Google/Firebase account needed.

## What's in this folder

```
lelf-erp-vercel-db/
├── public/
│   └── index.html      <- the whole app (open this locally to test with file://, Cloud Sync just won't connect)
├── api/
│   └── state.js         <- the backend: reads/writes one JSON file to Vercel Blob
├── package.json          <- lists the one dependency (@vercel/blob)
└── vercel.json            <- tells Vercel this isn't a framework project
```

## Setup (about 10 minutes, free)

1. **Get this folder onto Vercel.** Either:
   - Push this whole folder to a new GitHub repository, then at [vercel.com/new](https://vercel.com/new) click **Import** and pick that repo, or
   - Go to [vercel.com/new](https://vercel.com/new) and drag-and-drop this folder directly for a quick deploy without GitHub (fine for one person; GitHub is nicer if you'll keep editing the code later, since every push auto-redeploys).
2. Deploy it once with the default settings — no framework needed, nothing to configure yet.
3. In your new Vercel project, open the **Storage** tab → **Create Database** → choose **Blob** → set access to **Private** → give it any name → connect it to this project. Vercel automatically wires up the credentials — you don't create a separate account anywhere.
4. Open **Settings → Environment Variables** and add:
   - Name: `LELF_PASSCODE`
   - Value: any password you make up — this is the only thing protecting your data, so make it long and don't reuse one from elsewhere.

   Save it, then go to the **Deployments** tab and redeploy the latest deployment so the new variable takes effect.
5. Open your site's URL (something like `your-project.vercel.app`). Click **Sync → Cloud Sync (auto)**, type in the same passcode, click **Connect**. Do the exact same thing on every other device — same URL, same passcode.

That's it — every device that connects with the right passcode shares the same data. Changes push to the server within about a second of you making them, and other devices pick them up within about 20 seconds (or instantly if you switch back to that browser tab).

## Why a passcode instead of real accounts

This app is built for one person or a small team who all trust each other with
the same dataset — not a multi-tenant product with separate logins per user.
A single shared passcode is the simplest thing that's still meaningfully
protected: anyone without the passcode gets a `401 Unauthorized` from the API
and can never read or write your data, even if they find your URL.

If down the line you want real per-person accounts (so you can tell who
changed what), that's a bigger step up — Firebase Authentication (see the
other delivered variant, `lelf-erp.html`) already does this out of the box.

## Cost

Vercel Blob's free (Hobby) tier includes far more than a single small JSON
file will ever need: 5GB storage, 100,000 reads and 10,000 writes per month,
and 100GB of data transfer, all included at $0. For one JSON document that's
maybe a few hundred KB, updated a handful of times a day, you will not come
close to any of those limits.

## Local testing

Cloud Sync itself needs the real API route running on Vercel — `public/index.html`
opened directly as a `file://` won't be able to reach `/api/state`. Everything
else in the app (Pipeline, Companies, Messages, CSV import, manual backup/restore)
works exactly the same offline as it does deployed. If you want to test the API
locally before deploying, install the [Vercel CLI](https://vercel.com/docs/cli)
and run `vercel dev` from this folder.

## Honest limitation

This was built and code-reviewed without a live Vercel project or a real Blob
store to test against (no credentials available in the environment that built
this). The API logic follows Vercel's current documented `@vercel/blob` SDK
exactly, and the app-side fetch/poll logic was verified against a mocked
version of that API — but the real end-to-end round trip (deploy → connect →
sync between two actual devices) should be tested by you after setup. If
anything doesn't behave as described, check the function logs in your Vercel
project's **Deployments → (latest) → Functions** tab first — most issues show
up there with a clear error message.
