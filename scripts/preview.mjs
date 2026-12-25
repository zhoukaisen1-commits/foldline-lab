// Produce a static, script-free README figure with the same artwork and numbers.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './runtime.mjs';
import '../draw.js';
import '../tickets.js';
import '../geometry.js';
import '../artwork.js';
const {tickets}=globalThis.FoldlineTickets;
const {evaluate,nearest}=globalThis.Foldline;
const card=(id,label,x) => {
  const {spec}=tickets[id];
  const art={job:id,...globalThis.KiteProof};
  const check=evaluate(spec,art), plan=nearest(spec,art);
  const gap=(check.marks[0].separation/10).toFixed(1);
  const hero=globalThis.FoldlineArt.front({spec,art,check,prefix:id}).replace('<svg ', '<svg x="13" y="14" width="244" height="308" ');
  const detail=globalThis.FoldlineArt.detail(spec,art,check).replace('<svg ', '<svg x="268" y="146" width="249" height="66" ');
  const action=check.ok?'Keep the layout':'Move left '+(plan.cost/10).toFixed(1)+' mm';
  return `<g transform="translate(${x} 76)">
    <rect width="538" height="336" rx="15" fill="#fffefa" stroke="#d4d8d6"/>
    ${hero}
    <text x="269" y="54" font-size="15" letter-spacing="2" fill="#2343ad" font-weight="700">${id}</text>
    <text x="269" y="84" font-size="21" font-weight="bold">${label}</text>
    <text x="268" y="132" font-size="34" font-weight="bold">${gap} mm</text>
    ${detail}
    <text x="269" y="245" font-size="15" fill="#4c5870">Required gap ≥ 2.0 mm</text>
    <text x="269" y="282" font-size="22" font-weight="bold" fill="${check.ok?'#07624e':'#a63821'}">${action}</text>
  </g>`;
};
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="436" viewBox="0 0 1140 436" role="img" aria-labelledby="title" font-family="Arial,sans-serif" fill="#152540">
  <title id="title">Kite 17 artwork, two tickets. Worst clearance is 2.4 mm for the printed badge and 1.0 mm for the sticker.</title>
  <rect width="1140" height="436" rx="18" fill="#ebede8"/>
  <text x="30" y="49" font-size="31" font-weight="bold">Foldline</text>
  <text x="1108" y="47" text-anchor="end" font-size="15" letter-spacing="1.4" fill="#39485f">KITE 17   /   WORST ALIGNMENT</text>
  ${card('FL17P','Printed together',23)}
  ${card('FL17S','Sticker added later',579)}
</svg>\n`;
writeFileSync(join(root,'preview.svg'),svg);
