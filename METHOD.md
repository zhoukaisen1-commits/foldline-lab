# Reviewing a sleeve from a pinned ticket

## What to give an agent

Use an exact ticket ID from the docket. Both examples use the same 88 × 116 mm finished front panel, with scored folds on the left and right and trims at the top and bottom. The illustration uses the sleeve as a coordinate system. Treat each mark's entire rectangular reserve as occupied, including the corners of a round sticker.

```text
Read the docket ID. If it is absent or conflicts with the attachment method, hold the job.
Use node scripts/job.mjs ID [x y width height topBleed bottomBleed].
Use integers in tenths of a millimetre. Omit the six numbers only for the sample drawing.
If the command fails, stop and identify the missing information.
Report the job ID, original drawing, limiting offsets, minimum move and evidence path.
State which facts came from the ticket and which came from the calculation.
```

To use the image directly in another host, run these commands after installing dependencies. Choose a fresh config and an empty audit directory. The config contains local paths and stays on the receiver.

```sh
mkdir proof-audit
node node_modules/@knolo/cli/bin/knolo.mjs mount add sha256:d9d4dedfb3d63e7c2bfa3cfc35f909c1af2a227ec6ec828f7b59b777d7d66353 --path pack/skills.v5 --policy pack/policy.json --config proof-local.json --id sleeve --agent proof-reader --audit-dir proof-audit
node node_modules/@knolo/mcp/bin/knolo-mcp.mjs --config proof-local.json
```

Use stdio MCP. Call `knolo_search` with `{"query":"FL17S","imageIds":["sleeve"],"limit":2}`. Require a single hit. Send its `objectId`, `imageId` and `stateRoot` to `knolo_get`. For background on either task, look up “relative motion”, “proof handoff” or “minimum movement” separately. Do not silently substitute the most similar job name.

## Why the receipt needs a job check

The receipt covers an authorized search. It does not decide whether a particular physical proof can ship. Both example results come from the same image and use the same authorized principal. Comparing only their image pins cannot select the correct work order.

1. [runtime.mjs](scripts/runtime.mjs) copies six named skills to a fresh temporary home. The installed box builds and exports only the skills scope. The receiver mounts by digest, without a registry or a hosted vector database.
2. [replay.mjs](scripts/replay.mjs) compares the rebuilt bytes to the shipped image. Over stdio it checks status and pins, searches each ID, gets the corresponding object, then exports and redacts each caller. The CLI verifies and cites fresh and saved receipts independently. Receipt IDs, time and bundle hashes on fresh runs can change. Compare the image pins, query plan and result roots.
3. [evidence.mjs](scripts/evidence.mjs) checks the expected query term, one authorized hit, the retrieved object, its source and its ticket data. The page reads the checked snapshot in `tickets.js`. The CLI loads the ticket via MCP on each run.
4. The negative control swaps two verified bundles. It also searches an absent ID. Neither condition authorizes a geometry verdict.

Use `node scripts/preview.mjs` to regenerate the README figure. To prepare a different edition, change the sources and tests in a separate worktree without a `pack/` directory or `tickets.js`, then run `node scripts/replay.mjs --prepare`. It refuses to replace an existing release. Update pins and version references with the new evidence.

## Geometry

All dimensions use 0.1 mm units, downward Y and rightward X. The page restricts the horizontal slider to this example. The solver accepts up to 24 axis-aligned rectangular marks and moves the protected copy box on an integer grid. Print and independent sticker offsets range continuously over symmetric rectangles. Shared marks move exactly with the print. There is no rotation, skew or flex.

For one axis let the copy occupy `[p,p+a]`, the mark `[q,q+b]` and let `s` be print displacement minus mark displacement. The signed separation is

```text
max(q − p − a − s, p − q − b + s)
```

It is smallest when the two centers coincide or at the closest reachable offset. Clamp `(2q+b−2p−a)/2` to the relative travel range. One possible witness assigns as much of that shift as possible to the print and the rest to the mark. A negative value denotes overlap. X and Y travel are independent, so the two minimizing offsets can occur together. The larger of the two signed separations must reach the required gap. Each mark is evaluated independently. Witnesses for different marks need not occur on the same sheet.

Shrink the face by its copy insets and print travel, then by the copy size to get valid top-left corners. For each mark, a legal placement satisfies at least one of four closed half-planes. For example, a copy to the left must meet `x + width + gap + relativeTravelX ≤ markLeft`. Each selection of one half-plane per mark intersects the face in a box or the empty set. The nearest point of a nonempty box comes from clamping the original position on each axis. Its coordinates can only be the original coordinate, a face limit or a contact with a mark. Test their Cartesian product, at most `(2n + 3)²` points for n marks. Select minimum Manhattan travel, then least vertical motion, lower numeric Y, lower numeric X.

The tests independently enumerate offsets on the half grid (all interval endpoints and center alignments for these integer fixtures). They also exhaustively enumerate integer placements on 320 small layouts, plus all 221 moves costing at most 1 mm on the main job. A short background gets a separate result because moving the type cannot add ink at a cut.

## Reproduction notes

Windows x64 checks passed on Node 22.14.0 and 24.22.1. The locked runtime uses `@knolo/box` 0.1.2, `@knolo/mcp` 0.2.4, `@knolo/cli` 6.2.11, `@knolo/core` 6.2.7 and `@knolo/tools` 0.2.5. Use a local filesystem that supports hard links for receipt export.

The workflow follows the upstream [pack and mount](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [receipt](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) guides. No source text, user memory, host config or transcripts from a real print shop are included.
