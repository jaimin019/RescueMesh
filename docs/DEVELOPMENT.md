# Developer guide

## Core demo

Use Node 24. Run `npm test` and `npm start` from the project root. The basic Node server needs no package downloads. Open http://127.0.0.1:4173/ and inspect ports 4174 through 4176 for the individual intake sites. The Node server provides editable sample capacities. The Worker build provides the full RescueKit UI, immutable recipient definitions and persistent sample records.

The local advisor is optional. On Apple Silicon, inspect `setup.sh` before running it. It uses uv to download MLX and a pinned Qwen3 model into a work directory two levels above the project. The hosted build does not require those weights.

## Worker emulators

Use Wrangler 4 and esbuild from a trusted local installation. This build was tested with Wrangler 4.176.2 and esbuild 0.28.2. If installing into a disposable checkout, run the following commands from the project root.

```sh
npm install --no-save --package-lock=false wrangler@4.176.2 esbuild@0.28.2
node cloud/build.js
W=./node_modules/.bin/wrangler
"$W" d1 execute rescuemesh-demo --local --config .cloud/rescuemesh.json --file cloud/schema.sql
"$W" d1 execute rescuemesh-demo --local --config .cloud/rescuemesh.json --file cloud/transactions.sql
"$W" dev --local --config .cloud/rescuemesh.json --port 8787 --inspector-port 9787
```

In three separate terminals, run one of these commands each.

```sh
./node_modules/.bin/wrangler dev --local --config .cloud/rescuemesh-lotus.json --port 8788 --inspector-port 9788 --persist-to .wrangler/lotus
./node_modules/.bin/wrangler dev --local --config .cloud/rescuemesh-river.json --port 8789 --inspector-port 9789 --persist-to .wrangler/river
./node_modules/.bin/wrangler dev --local --config .cloud/rescuemesh-cedar.json --port 8790 --inspector-port 9790 --persist-to .wrangler/cedar
```

Open http://127.0.0.1:8787/kit/ for the builder. Local partner emulators serve fixed capacity fixtures. Public partners read the shared database. The local Worker has no hosted AI binding.

## QA

Use a separate test installation of Playwright and Chrome for browser scripts. Run the following from the project root.

| Command | Scope |
| --- | --- |
| `npm test` | Planner, transactions, onboarding, worker limits and website actions |
| `node browser-check.cjs` | Node partners, confirmation, capacity updates and consent refusal |
| `node cloud/portal-check.cjs` | Worker partner headers and direct questions |
| `node cloud/competition.cjs` | Worker guide, selective refusal, Cedar and screenshots |
| `node cloud/race-check.js` | Isolated emulator only. Creates competing sample holds and deletes its test records. |
| `node cloud/booking-check.cjs` | Isolated emulator only. Tests reallocation, persistence and release. |

The browser screenshot tool writes to docs/screens by default. Choose another SCREEN_DIR to preserve the included images. The mobile accessibility suite in cloud/qa.cjs additionally uses axe-core and a running Willow starter on 8090. Install test packages outside the deployed assets. For the official local check, set AGENTIC_WEB_DIR to a local checkout of [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) and run `sh check-local.sh`. The scripted local check skips real model traffic.

## Deployment boundary

The published demo uses four Worker names on one subdomain, one D1 database and the coordinator’s AI binding. Review account quotas before any deployment. The core browser demo works without them. The hosted model call budget is an application guard. It does not guarantee an account-wide usage ceiling.

For an independent deployment use your own Worker names and free resources. Inspect cloud/build.js and cloud/deploy.sh first. Supply SUBDOMAIN as the workers.dev subdomain label, DATABASE_ID as the D1 UUID, WRANGLER as the executable path and ESBUILD if it is outside node_modules. Run `sh cloud/deploy.sh` for dry runs. The explicit --publish flag applies schema files and publishes all four sites. Never commit generated configurations, deployment logs, local data or secrets. The runtime bundle is generated from the same vendored sources during build. The large optional LangGraph runner stays separate.

After release, verify each public root with `node conformance/check_site.mjs https://YOUR-ORIGIN/` from the organizer repository and run the consent demonstration. A scripted test cannot replace the full public check.

## Adding a permanent partner

Append a facility in facilities.js. Preserve the prior order because D1 holds use numeric positions. Add a matching Worker at the end of the build and deployment lists. Check the manifest alias and bridge caller origin. Run tests for the new inventory, four-driver limits, denied reads and old holds before publishing. The RescueKit wizard deliberately cannot grant a stranger rights to reserve inventory.

The demo is suitable for evaluation using fictional data. Before any real operation, establish an identity and authorization model, organization-specific data ownership, privacy and retention controls, and food safety processes with qualified local partners.
