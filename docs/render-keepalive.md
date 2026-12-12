# Render keep-alive workflow

The GitHub Actions workflow at `.github/workflows/render-keepalive.yml` sends an HTTP request to each Render health endpoint every 10 minutes. It can also be started manually from the repository's Actions tab.

## Configure the endpoint URLs

After both Render services are deployed, open the GitHub repository and add these repository variables under **Settings → Secrets and variables → Actions → Variables**:

| Variable | Value |
|---|---|
| `BACKEND_HEALTH_URL` | `https://<backend-service>.onrender.com/health` |
| `AI_HEALTH_URL` | `https://<ai-service>.onrender.com/health` |

The URLs are not credentials, so repository variables are appropriate. Keep `DATABASE_URL`, `AI_TOKEN`, and `GEMINI_API_KEY` in the relevant Render service environment variables; never add those to this workflow or to Vercel.

Push the workflow to the repository's default branch. GitHub scheduled workflows run from the default branch. The current project folder is not initialized as a Git repository, so this workflow will not run until the project is uploaded to GitHub.

## Limits

This workflow runs outside Render. A process inside a sleeping Render service cannot reliably wake itself. GitHub-hosted Actions are free for public repositories; private repositories use the account's included Actions minutes and may incur charges after those minutes are used. A 10-minute schedule runs about 4,320 jobs in a 30-day month, and GitHub rounds private-repository job time up to whole minutes.

The pings can keep both free Render services receiving traffic, but they consume Render's shared 750 free instance hours. If both stay awake continuously, that allowance lasts about 15.6 days in a 30-day month. Render then suspends free services until the next monthly reset when no billing method is configured. This is suitable for a demo, not continuous free hosting.
