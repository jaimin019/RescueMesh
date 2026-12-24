# Your RescueKit starter

Use Node.js 22 or later. Extract the full ZIP and run `node server.js` in the folder containing package.json. Open the exact 127.0.0.1 URL printed by the server. No npm install, API key or cloud service is needed. Stop with Ctrl+C.

## Try it

Enter the sample question and submit it. The browser runs the published agent and calls a read-only action. The local deterministic router returns that action's receipt. It does not interpret arbitrary conversation or perform bookings. The site does not use or modify RescueMesh D1 inventory.

## Adapt it

- agent-manifest.json declares the entry point, network URL, router, caller allowlist and tools. Change the loopback port in llm_router.base_url and restart to move the local server.
- intake.json or donation.json contains the public organization and count in metadata.recipient.capacity or metadata.donor.meals. Edit the count, save and refresh. Keep all credentials, personal information and sensitive addresses out of these files.
- site-actions.js reads current data on every call. Replace the lookup with your own authorized read-only endpoint. Keep a consistent JSON shape. Validate returned data and never trust text as executable code.
- index.html and site.js host the user interface. bridge.html runs an isolated action bridge for callers in actions.callerOrigins. An empty list shares no bridge actions. The static JSON remains publicly readable.
- server.js is a local development server. For public use deploy a separate HTTPS host with a same-origin /v1/chat/completions endpoint, serve all runtime assets and public JSON with CORS, change the declared router URL, and configure exact caller origins. Do not expose the local listener. Keep model keys on a server.
- For manual discovery, serve a recipient and use its base URL followed by /intake in the coordinator's + Partner form. Use local HTTP with local HTTP and public HTTPS with public HTTPS. Hosts must be reachable from the visitor's browser. No automatic directory membership or capacity reservation is implied. Donor sites are standalone examples.
- Run the Cognizant checker from the agentic-web repository with node conformance/check_site.mjs followed by the site URL. Add --local-site --scripted-only for a local smoke test. A local pass is not a public certification.

## Attribution

The unmodified runtime/ is from cognizant-ai-labs/agentic-web at a54a1e499ad0f8166752795cb13210b87b4eb0e9. See runtime/LICENSE.txt and runtime/README.md. The starter files outside runtime/ are provided under the included MIT license.
