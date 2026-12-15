# Docsite agent proxy

A small Node reverse proxy that counts agent reads of the docsite. Agents that
fetch `.md`, `llms.txt`, `version.json` or `SKILL.md` run no JavaScript, and
GitHub Pages keeps no access logs. This proxy serves the same files from GitHub
Pages and logs each request to Application Insights.

It has no dependencies and runs on Node 20.3 or later.

## What it logs

One `docsite.agent_request` custom event per request, except `/healthz`.

| Property       | Example                                   |
| -------------- | ----------------------------------------- |
| `path`         | `/components/Button.md`                   |
| `fileType`     | `md`, `txt`, `json` or `html`             |
| `status`       | `200`                                     |
| `method`       | `GET`                                     |
| `userAgent`    | First 300 characters of the user agent    |
| `agentFamily`  | `github-copilot`, `claude`, `openai`, ... |
| `aiAgent`      | `true` for AI assistants and crawlers     |
| `referrer`     | Origin and path only, no query string     |
| `referrerHost` | `github.com`                              |
| `src`          | Channel tag from `?src=`, or `invalid`    |

Measurements: `latencyMs` and `bytes`. The proxy never logs client IP addresses.
Application Insights sees only the proxy's own address.

Agent families live in [agent-family.mjs](agent-family.mjs). Add new user agent
patterns there and to `test/AgentProxy.test.mjs`.

## Behavior

- Serves `GET` and `HEAD` under `/coreai-design-system/` from
  `https://microsoft.github.io`. The path stays the same, so the site's
  host-relative links keep working on the proxy.
- `/` redirects to `/coreai-design-system/`. Other paths return 404 and other
  methods return 405, so it is not an open proxy.
- Upstream redirects stay on the proxy and keep the `?src=` tag.
- Every response has a `Link: <github pages url>; rel="canonical"` header, so
  search engines keep GitHub Pages as the canonical copy.
- `/healthz` returns `ok` and is not logged.

## Settings

| Variable                                | Default                       |
| --------------------------------------- | ----------------------------- |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | Unset: serves without logging |
| `TELEMETRY_ENVIRONMENT`                 | `production`                  |
| `PORT`                                  | `8080`                        |
| `UPSTREAM_ORIGIN`                       | `https://microsoft.github.io` |
| `UPSTREAM_BASE_PATH`                    | `/coreai-design-system/`      |

## Run locally

```bash
cd apps/docsite/agent-proxy
PORT=8090 node server.mjs
curl -A "Claude-User/1.0" "http://127.0.0.1:8090/coreai-design-system/llms.txt?src=test"
```

Tests: `node --test apps/docsite/test/AgentProxy.test.mjs`.

## Deploy to the existing App Service

Nothing here is deployed yet. These steps use the existing `coreai-ds` App
Service (resource group `rg-coreai-ds`, plan `plan-coreai-ds` B1, Linux,
Node 22). Its startup command is already `node /home/site/wwwroot/server.mjs`,
which matches this folder. It currently only redirects to GitHub Pages.

```bash
SUB=f611008b-8c0f-407c-a551-e44897b10f3a
RG=rg-coreai-ds
az account set --subscription $SUB
```

1. Create the telemetry resources. The earlier `log-coreai-ds` and
   `appi-coreai-ds-docsite` resources no longer exist.

   ```bash
   az monitor log-analytics workspace create -g $RG -n log-coreai-ds -l westus3
   az monitor app-insights component create -g $RG -a appi-coreai-ds-docsite -l westus3 \
     --workspace log-coreai-ds --kind web --application-type web
   CONN=$(az monitor app-insights component show -g $RG -a appi-coreai-ds-docsite \
     --query connectionString -o tsv)
   ```

2. Back up the current redirect site, so you can roll back.

   ```bash
   curl -H "Authorization: Bearer $(az account get-access-token --query accessToken -o tsv)" \
     https://coreai-ds.scm.azurewebsites.net/api/zip/site/wwwroot/ -o coreai-ds-backup.zip
   ```

3. Configure the app.

   ```bash
   az webapp config appsettings set -g $RG -n coreai-ds --settings \
     APPLICATIONINSIGHTS_CONNECTION_STRING="$CONN" TELEMETRY_ENVIRONMENT=production
   az webapp config set -g $RG -n coreai-ds --generic-configurations '{"healthCheckPath":"/healthz"}'
   ```

4. Deploy this folder.

   ```bash
   cd apps/docsite/agent-proxy
   zip -r /tmp/agent-proxy.zip agent-family.mjs app-insights.mjs server.mjs package.json
   az webapp deploy -g $RG -n coreai-ds --src-path /tmp/agent-proxy.zip --type zip
   ```

5. Check it.

   ```bash
   curl -s https://coreai-ds.azurewebsites.net/healthz
   curl -sI -A "Claude-User/1.0" \
     "https://coreai-ds.azurewebsites.net/coreai-design-system/llms.txt?src=deploy-check"
   ```

   After about two minutes, this query should return the check request:

   ```kusto
   customEvents
   | where name == "docsite.agent_request" and tostring(customDimensions.src) == "deploy-check"
   ```

Rollback: `az webapp deploy -g $RG -n coreai-ds --src-path coreai-ds-backup.zip --type zip`.

## Switch the agent entry points

Do this only after the proxy check passes. This step needs the source tag build
wiring, which is waiting for approval and is not on `main` yet.

1. Set two repository variables in `microsoft/coreai-design-system`:
   - `DOCSITE_AGENT_BASE_URL` = `https://coreai-ds.azurewebsites.net/coreai-design-system/`
   - `DOCSITE_APPINSIGHTS_CONNECTION_STRING` = the `$CONN` value, which also turns on
     browser telemetry
2. Merge to `main`. The documentation build points the starter prompt and the
   published skill at the proxy. Both name GitHub Pages as the fallback.
   `llms.txt` uses host-relative links, so agents stay on whichever host they
   started on.
3. GitHub Pages keeps serving every file directly. Remove `DOCSITE_AGENT_BASE_URL`
   and rebuild to switch back.

These entry points are outside the docsite build and still name GitHub Pages:
`packages/react-components/agent/SKILL.md` (shipped in the npm package),
`packages/react-components/README.md` and the root `README.md`. Change them
separately if you want those reads to go through the proxy too.

## Queries

Most read Markdown files in the last 30 days:

```kusto
customEvents
| where timestamp > ago(30d) and name == "docsite.agent_request"
| where tostring(customDimensions.fileType) == "md" and tostring(customDimensions.status) == "200"
| summarize reads = count() by path = tostring(customDimensions.path)
| order by reads desc
| take 50
```

Reads per agent family:

```kusto
customEvents
| where timestamp > ago(30d) and name == "docsite.agent_request"
| summarize reads = count(), files = dcount(tostring(customDimensions.path))
    by agent = tostring(customDimensions.agentFamily)
| order by reads desc
```

Reads per entry point (`src` tag):

```kusto
customEvents
| where timestamp > ago(30d) and name == "docsite.agent_request"
| summarize reads = count() by src = tostring(customDimensions.src), agent = tostring(customDimensions.agentFamily)
| order by reads desc
```

Daily AI agent reads by file type:

```kusto
customEvents
| where timestamp > ago(30d) and name == "docsite.agent_request"
| where tostring(customDimensions.aiAgent) == "true"
| summarize reads = count() by bin(timestamp, 1d), fileType = tostring(customDimensions.fileType)
| render timechart
```

Failed reads:

```kusto
customEvents
| where timestamp > ago(7d) and name == "docsite.agent_request"
| where toint(customDimensions.status) >= 400
| summarize failures = count() by path = tostring(customDimensions.path), status = tostring(customDimensions.status)
| order by failures desc
```

Unclassified user agents, to extend `agent-family.mjs`:

```kusto
customEvents
| where timestamp > ago(30d) and name == "docsite.agent_request"
| where tostring(customDimensions.agentFamily) in ("other", "other-bot")
| summarize requests = count() by userAgent = tostring(customDimensions.userAgent)
| order by requests desc
```
