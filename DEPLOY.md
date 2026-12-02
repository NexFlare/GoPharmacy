# Deploying GoPharmacy

- **Database:** Supabase Postgres, Mumbai region
- **App:** the new AWS Amplify ("Gen 3", addresses like `https://<app>.amplify.app`), Mumbai region, connected to this GitHub repository

Every push to the connected branch then deploys automatically: Amplify runs the database migrations and builds the app (see `amplify.jsonc`).

`amplify.jsonc` is what the new Amplify reads. The older Amplify Hosting's `amplify.yml` is **not** read by it: without `amplify.jsonc` the build skips the database step, and the site deploys with an empty database.

Takes about 20 minutes. You need a Supabase account and an AWS account.

---

## 1. Create the database (Supabase)

1. Sign in at **supabase.com** → **New project**.
2. **Name:** `gopharmacy` · **Region:** South Asia (Mumbai) · **Database password:** click *Generate*, then save it in your password manager.
   - Use letters and numbers only. Symbols in the password have to be URL-encoded in the connection string, which is easy to get wrong.
3. Wait for the project to finish setting up (a minute or two).
4. Click **Connect** (top of the project page) → **Transaction pooler** → copy the **URI**. It looks like:
   `postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`
5. Replace `[YOUR-PASSWORD]` with the database password. This is your **`DATABASE_URL`**. Keep it secret.

Use the **Transaction pooler** string, not "Direct connection". The direct one is IPv6-only on Supabase's free plan, and AWS Amplify can't reach it.

**Plan:** the free plan is fine for setting up and testing. Free projects may be paused when inactive, so move to a paid plan before the site is used by a real pharmacy. A paused database means the public page and admin stop working.

The app doesn't use Supabase's built-in web API. The first deploy locks all tables away from it with row-level security, so no extra settings are needed there.

## 2. Make a session secret

This secret signs admin logins. In any browser, open the developer console (F12 → Console), paste this and press Enter:

```js
Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("")
```

Copy the 64-character result. This is your **`SESSION_SECRET`**. Keep it secret. Changing it later signs everyone out.

## 3. Create the app (AWS Amplify)

1. Sign in to the AWS console. Top right, switch the region to **Asia Pacific (Mumbai) ap-south-1**.
2. Open **AWS Amplify** → **Create new app** → **GitHub** → authorise AWS and pick **NexFlare/GoPharmacy**.
3. **Branch:** `main` (or `feature/deploy` for a trial before merging).
4. Amplify reads `amplify.jsonc` from the repository (app name `gopharmacy`; build = migrations, then Amplify's Next.js adapter). Leave the build settings as they are, and name the app `gopharmacy` to match the file.
5. Add the environment variables (in the console under *environment variables*, or with `aws amplifygen3 var set`). Store `DATABASE_URL`, `SESSION_SECRET` and `ADMIN_PASSWORD` as **secrets**. They must be available to the **build** as well as the running app, since migrations run during the build:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | from step 1 |
   | `SESSION_SECRET` | from step 2 |
   | `ADMIN_EMAIL` | the email you'll log in with |
   | `ADMIN_PASSWORD` | a strong password (10+ characters) for your first login |

6. **Save and deploy.** The first build takes a few minutes.

## 4. First login

1. When the build is green, Amplify shows the app address, like `https://gopharmacy.amplify.app`. In the build log you should see `Migrations applied.` and, the first time, `Created first admin login: …`.
2. Open `<address>/api/health`. You should see `{"ok":true,"db":"up",…}`.
3. Open `<address>/admin/login` and sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
4. Back in the app's environment variables:
   - **Delete `ADMIN_PASSWORD`.** It's only needed once.
   - **Add `NEXT_PUBLIC_SITE_URL`** = the app address (no trailing slash). The QR poster uses it.
5. **Redeploy** (variables take effect on the next deployment) so the QR code picks up the address.

## 5. Pharmacist photos (S3)

Photos are stored in an S3 bucket in the same AWS account. The app reaches it through an Amplify **S3 integration**:
Amplify gives the server short-lived credentials limited to that bucket, so no access keys are stored anywhere.

1. **Bucket** (already created for this app): `gopharmacy-media-794339549546` in `ap-south-1`.
   Encrypted at rest (SSE-S3), HTTPS only, ACLs disabled, and public read on `pharmacists/*` only
   (the order requires the photos on the public page). Everything else in it is private and it can't be listed.
2. **Connect it to the app** (once), from a computer with the AWS CLI signed in to this account:

   ```bash
   aws amplifygen3 integration connect s3 --name pharmacist_photos --id gopharmacy-media-794339549546 \
     --app gopharmacy --env production --region ap-south-1
   ```

   Or in the Amplify console: the app → **Integrations** → connect **Amazon S3** → choose the bucket → environment **production**.
   This adds `BUCKET_NAME` and `BUCKET_REGION` to the environment.
3. **Redeploy** production. The pharmacist form then shows **Add photo** (until then it says photo upload isn't set up).

Photos are resized to at most 800 px on the phone before upload (which also strips location data), checked on the
server (JPG, PNG or WebP, up to 5 MB), and the old file is deleted when a photo is replaced or removed.

## 6. Add the first pharmacy

In the admin, use **+ Add a pharmacy**. Fill in the pharmacy and license details, and optionally create the staff login. Its password is shown once, so share it privately. Then add pharmacists and products, and print the QR poster from the dashboard.

---

## Later

- **Own domain** (e.g. `gopharmacy.in`): Amplify → **Hosting → Custom domains**. Amplify issues the HTTPS certificate. Then update `NEXT_PUBLIC_SITE_URL` and redeploy. Reprint posters if the address changed.
- **Backups:** Supabase keeps daily backups on paid plans. Check its *Database → Backups* page.
- **Monitoring:** point any uptime checker at `/api/health`.
- **Password reset for a user:** from a computer with Node.js and this repository:
  `DATABASE_URL="…" npm run user:create -- --email someone@example.in --reset`

## Troubleshooting

| Symptom | Fix |
|---|---|
| Build fails: "DATABASE_URL is not set for this build" | Add it to the environment variables (available to the build), then redeploy. |
| Build fails at `db:migrate` with a connection error | Check that `DATABASE_URL` is the **Transaction pooler** URI with the password filled in. |
| `/api/health` shows `"db":"down"` | Same as above. Also check that the Supabase project isn't paused. |
| Site loads but pages show an error; Supabase logs say `relation "pharmacies" does not exist` | Migrations didn't run: check `amplify.jsonc` is on the deployed branch and the build log shows `Migrations applied.` |
| Login works, then you're signed out straight away | The site must be opened over `https://` (Amplify does this by default). |
| QR poster shows `localhost` | Set `NEXT_PUBLIC_SITE_URL` and redeploy. |

## Security notes

- Store `DATABASE_URL`, `SESSION_SECRET` and `ADMIN_PASSWORD` as Amplify **secrets**. Keep AWS access limited to people who need it.
- `ADMIN_PASSWORD` is only used during the build to create the first admin, and is never written into the app.
- Sign-in attempts are rate-limited per email, and stored in the database so the limit holds across AWS's serverless instances.
