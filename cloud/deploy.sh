#!/bin/sh
# Use a Workers Free account. Only deploy to names you own.
set -eu
cd "$(dirname "$0")/.."
: "${SUBDOMAIN:?Set the workers.dev subdomain only}"
: "${DATABASE_ID:?Set the UUID of the rescuemesh-demo D1 database}"
: "${WRANGLER:=../../work/cloud/node_modules/.bin/wrangler}"
if [ "$SUBDOMAIN" = example ] || [ "$DATABASE_ID" = 00000000-0000-0000-0000-000000000001 ]; then exit 2; fi
node cloud/build.js
npm test
for n in rescuemesh-lotus rescuemesh-river rescuemesh-cedar rescuemesh; do
 "$WRANGLER" deploy --dry-run --config ".release/$n.json"
done
if [ "${1:-}" != "--publish" ]; then echo "Dry run only"; exit 0; fi
"$WRANGLER" d1 execute rescuemesh-demo --remote --config .release/rescuemesh.json --file cloud/schema.sql
"$WRANGLER" d1 execute rescuemesh-demo --remote --config .release/rescuemesh.json --file cloud/transactions.sql
for n in rescuemesh-lotus rescuemesh-river rescuemesh-cedar rescuemesh; do
 "$WRANGLER" deploy --config ".release/$n.json"
 curl --fail --retry 4 --retry-all-errors "https://$n.$SUBDOMAIN.workers.dev/agent-manifest.json"
done
