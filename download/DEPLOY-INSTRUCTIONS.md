# Midlands Tutoring Academy — Vercel deployment instructions

## Step 1 — Add the SSH deploy key to GitHub

1. Open https://github.com/JacobSeatlholo/Midlands-tutoring-academy-demo/settings/keys/new
2. Title: `Business Hustle demo push key`
3. Tick **Allow write access**
4. Paste the entire contents of `midlands-tutoring-academy-deploy-key.pub`:

```
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBUqt1y7/ciLIUip/CROrPouqMlKMv4Sd0BaOI4NDSHz midlands-tutoring-academy-demo@business-hustle
```

5. Click **Add key**.

## Step 2 — Push the demo

After the deploy key is added, re-run the push from the sandbox:

```bash
cd /home/z/my-project
GIT_SSH_COMMAND="/home/z/.local/bin/git-ssh-wrapper" git push -u origin main
```

Or from any machine with the private key:

```bash
git clone git@github.com:JacobSeatlholo/Midlands-tutoring-academy-demo.git
```

## Step 3 — Deploy to Vercel

1. Visit https://vercel.com/new
2. Import the GitHub repo `JacobSeatlholo/Midlands-tutoring-academy-demo`
3. Vercel auto-detects Next.js — keep the defaults
4. No environment variables are required
5. Click **Deploy** — the demo will be live in under 2 minutes.

## Demo accounts (for the client)

| Role    | Email                     | Password    |
|---------|---------------------------|-------------|
| Parent  | `parent@midlands.co.za`   | `parent123` |
| Teacher| `ashiq@midlands.co.za`    | `ashiq123`  |
| Admin   | `admin@midlands.co.za`    | `admin123`  |

Any new email + a 4+ character password will auto-create a parent demo account
so the client can show prospective customers the signup flow too.
