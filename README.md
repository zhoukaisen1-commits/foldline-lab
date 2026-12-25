# Foldline

**Can a print assistant use a valid receipt for the wrong job?** Two production tickets share an identical sleeve drawing. The artwork passes when the badge travels with the ink. Add the same badge as a sticker and the code needs to move 1 mm left.

![Two front panels and the worst gap for each production method](preview.svg)

[中文说明](GUIDE.zh.md) · [Ticket data](knowledge) · [Verified query outputs](pack) · [Geometry and evidence checks](METHOD.md)

## Try it in a minute

Download and unzip the repository. Open **index.html** in a browser. Switch tickets, drag the code or try a short top bleed. Select **Move left 1.0 mm** on the initial proof. The minimum gap reaches 2.0 mm exactly. No server or network is needed. This view uses a checked-in snapshot. Expand the arithmetic to see the exact command for your drawing.

For a fresh review use Node.js 22 or 24 and npm. Only dependency installation requires registry access.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run replay
node scripts/job.mjs FL17S
```

The last command checks a portable receipt against the shipped image, gets the matching object over MCP, and emits a JSON handoff. It includes a physically possible pair of offsets, a minimum move, the supporting object ID and the verified citation. Try a corrected drawing with `node scripts/job.mjs FL17S 110 770 460 100 28 28`. Use `FL17X` to see an unknown job stop without a verdict.

## What travels with the proof

The Apache-2.0 [V5 image](pack/skills.v5) contains two machine-readable tickets and four bilingual field guides. The [policy](pack/policy.json) permits local retrieval as `box:reader`. Dimensions are synthetic. The input drawing lives separately in [artwork.js](artwork.js).

| Ticket | Worst gap | Placement | Portable evidence |
| --- | ---: | --- | --- |
| [FL17P](knowledge/ink/SKILL.md) · same pass | 2.4 mm | Keep | [Bundle](pack/ink.receipt.json) · [Verify](pack/ink.verify.json) · [Cite](pack/ink.cite.json) |
| [FL17S](knowledge/seal/SKILL.md) · sticker | 1.0 mm | Left 1.0 mm | [Bundle](pack/seal.receipt.json) · [Verify](pack/seal.verify.json) · [Cite](pack/seal.cite.json) |

```text
sha256    d9d4dedfb3d63e7c2bfa3cfc35f909c1af2a227ec6ec828f7b59b777d7d66353
stateRoot sha256-5c4edeefaa222163f408e7a8222280ca444e947e443e2b6b6490feaa032819d0
```

Check the shipped sticker receipt directly after installing dependencies.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify pack/seal.receipt.json --pack pack/skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite pack/seal.receipt.json --pack pack/skills.v5
```

`npm run replay` rebuilds the image byte for byte, mounts it with the published MCP server and exports two new receipts. It verifies and cites both fresh and shipped bundles. It then swaps the verified bundles and checks that the job-specific gate rejects both mismatches. A receipt checks retrieval integrity. The drawing, geometry and shop approval remain separate decisions.

Built for [Knolo Challenge #294, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294). Original exercise, vector artwork, implementation and tests created by OpenAI Codex under the account holder's authorization. [Apache-2.0](LICENSE) covers the sources, image, illustrations and example data.
