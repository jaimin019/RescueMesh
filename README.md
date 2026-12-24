# RescueMesh + RescueKit

**180 meals. 45 minutes. Four drivers.** A hotel has more food than its three usual recipients can accept. RescueMesh lets a dispatcher ask three independent websites for capacity, review a proposed route and recover when a volunteer drops out.

[Open Dispatch](https://rescuemesh.rescue-lab-038dd0.workers.dev/) · [Guided rescue](https://rescuemesh.rescue-lab-038dd0.workers.dev/?demo=1) · [RescueKit](https://rescuemesh.rescue-lab-038dd0.workers.dev/kit/) · [Manifest](https://rescuemesh.rescue-lab-038dd0.workers.dev/agent-manifest.json)

![Same donation and drivers with Cedar allowed and declined](docs/screens/comparison.png)

All organizations, people, travel times and capacities are fictional. This is a browser-based simulation. No real pickup, delivery or message is sent. Use sample data only.

## Try one decision twice

1. Start the guide and allow the three published intake networks. Inspect **Agent activity** and **Connection history**. The browser checks each reply against the runtime trace.
2. Cancel Anya’s trip. Watch the assignments change, then bring her back. The guide writes no reservations.
3. Try again. Allow Lotus and Riverbank, then decline Cedar. The missing capacity changes the actual allocation. A denied site contributes nothing.
4. Open **Dispatch** for the separate sandbox. Ask “What if we had 190 meals?” or “Set 180 meals”. An edit requires confirmation. Saving an approval summary and reserving sample capacity are separate actions.

| Scenario with empty inventory holds | Maximum across eligible trips | Unmatched out of 180 |
| --- | ---: | ---: |
| Three local recipients only | 120 | 60 |
| Lotus and Riverbank allowed | 170 | 10 |
| All three partners allowed | 195 | 0 |
| All allowed, one driver lost | 155 | 25 |

The planner gives each available driver one direct trip of at most 120 meals. It filters by travel time, selects the highest capacities, assigns in travel-time order and preserves previous drivers where possible. Existing holds can reduce published partner availability. The preview uses fixed local fixtures. Reservation requests recheck all six recipients against the shared ledger.

## Four origins

| Site | Public interface | Local port |
| --- | --- | ---: |
| [Dispatch](https://rescuemesh.rescue-lab-038dd0.workers.dev/) | [Dispatch graph](https://rescuemesh.rescue-lab-038dd0.workers.dev/dispatch.json) · [Directory](https://rescuemesh.rescue-lab-038dd0.workers.dev/directory) | 4173 |
| [Lotus Community Kitchen](https://rescuemesh-lotus.rescue-lab-038dd0.workers.dev/) | [Intake](https://rescuemesh-lotus.rescue-lab-038dd0.workers.dev/intake.json) · 45 slots | 4174 |
| [Riverbank Pantry](https://rescuemesh-river.rescue-lab-038dd0.workers.dev/) | [Intake](https://rescuemesh-river.rescue-lab-038dd0.workers.dev/intake.json) · 35 slots | 4175 |
| [Cedar Community Fridge](https://rescuemesh-cedar.rescue-lab-038dd0.workers.dev/) | [Intake](https://rescuemesh-cedar.rescue-lab-038dd0.workers.dev/intake.json) · 60 slots | 4176 |

Every origin serves its own `/agent-manifest.json`, browser engine, website actions and interactive page. Each is deployed separately in the same Cloudflare account. The recipient sites share a D1 sample ledger with the coordinator.

## Run locally

Use Node.js 24. The core demo uses built-in Node modules and vendored browser code. No install, provider key or cloud account is needed for the basic flow.

```sh
npm test
npm start
```

Open [the local guide](http://127.0.0.1:4173/?demo=1). Use 127.0.0.1 consistently because consent and bridge checks depend on exact origins. Stop with Ctrl+C. To run a single site use `PORT=4176 node server.js` and start the other ports in separate terminals. The Node demo resets on restart and lets you change sample recipient capacities. The public build adds persistent holds, the RescueKit ZIP builder and optional hosted explanations.

## Architecture

![Dispatch browser, consented intake reads, optional AI and shared inventory](docs/architecture.svg)

- **Browser runtime** · The coordinator loads the directory and network. The reference engine runs the permitted remote definitions in the browser and uses the recipient action bridge for a capacity read. The directed directory is curated. It does not crawl the web.
- **Reasoning** · Tool selection in the main network uses a deterministic demo router. The planner computes allocations. Workers AI provides optional hosted explanations and advisory choices. It cannot book trips. The application caps hosted inference requests at 250 per UTC day. Free account quotas still apply.
- **Persistence** · The hosted sandbox stores sample drafts for up to 24 hours of access. A hold lasts at most ten minutes or until the delivery window closes. Version checks and a conditional SQLite update protect shared capacity. Browser-held tokens isolate demo records. Real organizations would need authentication, independent inventory integration and operational controls.
- **RescueKit** · Build a recipient or donor, inspect the generated manifest, validate the graph and download a standalone starter. Preview Willow in Dispatch without granting shared inventory rights. The **Partner** form also reads a compatible public intake snapshot with permission. [Try the builder](https://rescuemesh.rescue-lab-038dd0.workers.dev/kit/).

## Develop and verify

- `facilities.js` fixes the inventory order. Preserve existing indices when adding a registered recipient. Update the deployment names and bridge origins, then verify authorization and reservation behavior.
- `node cloud/build.js` prepares local Worker configurations in .cloud for ports 8787–8790. [Developer guide](docs/DEVELOPMENT.md) covers setup and checks.
- `node browser-check.cjs` exercises fresh Node sites using Playwright and Chrome. `cloud/competition.cjs` captures the guide and Cedar on the Worker build. Set DEMO_URL to the coordinator origin, without a trailing slash.

## Attribution

The browser runtime is vendored from [Cognizant AI Labs agentic-web](https://github.com/cognizant-ai-labs/agentic-web/tree/a54a1e499ad0f8166752795cb13210b87b4eb0e9/examples/harbor_tours_agentified) under its [Apache 2.0 license](runtime/LICENSE.txt). See [runtime notes](runtime/README.md), [Lucide](Lucide-LICENSE), [Manrope](Manrope-LICENSE) and [fflate](kit/fflate-LICENSE.txt). The application, planner, guide, hosted adapters and RescueKit wizard are project code. Third-party component licenses apply to their respective files.

## Public demo

[View the partner network](docs/screens/network.png) · [Driver recovery](docs/screens/recovery.png) · [Cedar intake](docs/screens/cedar.png) · [Starter builder](docs/screens/rescuekit.png)

To reproduce the public conformance checks, follow the [developer guide](docs/DEVELOPMENT.md). The guide also explains how to run independent sites locally without uploading any records.
