#!/bin/sh
# Start the demo first. Only test loopback sites with sample data.
set -eu
cd "$(dirname "$0")"
checker="${AGENTIC_WEB_DIR:-../../work/spec}/conformance/check_site.mjs"
if [ ! -f "$checker" ]; then
 echo "Set AGENTIC_WEB_DIR to your checkout of cognizant-ai-labs/agentic-web." >&2
 exit 2
fi
status=0
for port in 4173 4174 4175 4176; do
 echo "Checking local site $port"
 node "$checker" "http://127.0.0.1:$port/" --local-site --scripted-only || status=1
done
exit "$status"
