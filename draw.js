// Original vector artwork. All measurements use the same grid as geometry.js.
(function(host) {
  'use strict';
  const mm = n => (n / 10).toFixed(1);
  const stock = '#fff7de';
  function front({spec, art, check, witness=true, guides=true, prefix='kit'}) {
    const [x,y,w,h]=art.box, [width,height]=spec.panel;
    const [sx,sy,sw,sh]=spec.marks[0].box;
    const [ix,iy]=witness ? check.marks[0].ink : [0,0];
    const [mx,my]=witness ? check.marks[0].mark : [0,0];
    const [left,top,right,bottom]=spec.insets;
    const warning=!(check.copyOK);
    const lines = Array.from({length:8},(_,n)=>{
      const y=94+n*30;
      return `<path d="M-35 ${y} Q 243 ${y-110} 460 ${y} T 951 ${y-48}" />`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -58 1020 1276" role="img" aria-label="Kite 17 sleeve, folded front panel" font-family="Arial,sans-serif">
    <defs><clipPath id="${prefix}cut"><rect width="880" height="1160"/></clipPath></defs>
    <rect width="880" height="1160" x="9" y="12" rx="3" fill="#112c39" opacity=".12"/>
    <rect width="880" height="1160" fill="#243fbb"/>
    <g clip-path="url(#${prefix}cut)">
      <g transform="translate(${ix} ${iy})">
        <rect x="-12" y="-12" width="904" height="1184" fill="#2445ba"/>
        <g stroke="#8ca9fc" stroke-width="2.1" fill="none" opacity=".47">${lines}</g>
        <path fill="#152d85" d="M-15 575 L458 307L917 548V1190H-15Z" />
        <circle cx="698" cy="194" r="95" fill="#ffb93e"/>
        <g fill="${stock}" font-size="25" letter-spacing="4" font-weight="bold">
          <text x="65" y="91">FIELDWORK</text><text x="807" y="91" text-anchor="end">Nº 17</text>
        </g>
        <text x="45" y="337" font-size="278" letter-spacing="-16" font-weight="900" fill="${stock}">KITE</text>
        <path d="M460 615C369 499 104 550 113 638S397 639 550 548C721 445 839 541 966 476" fill="none" stroke="${stock}" stroke-width="4" stroke-dasharray="14 12"/>
        <g transform="translate(422 454) rotate(-12)">
          <path d="M-316 -79L326 -116L-16 221L-68 65Z" fill="#ffd451"/>
          <path d="M-316 -79L326 -116L-68 65Z" fill="#fff8db"/>
          <path d="M-68 65L326 -116L20 121L-16 221Z" fill="#d7492c"/>
          <path d="M-16 221L20 121L77 140Z" fill="#972d29"/>
          <path d="M-6 78L326 -116L172 200Z" fill="#ff8757"/>
          <path d="M-6 78L326 -116L71 44Z" fill="#ffac73"/>
        </g>
        <g fill="#829ae8"><path d="M-20 939L315 1063L631 942L922 1105V1199H-20Z"/></g>
        <path d="M-25 990L271 1071L559 1006L910 921V1190H-25Z" fill="#203b9e"/>
        <path d="M-15 944L275 1066L537 1118L900 1031V1190H-15Z" fill="#122766"/>
        <g font-weight="bold" fill="${stock}" font-size="24">
          <text x="68" y="1089" letter-spacing="3">FOLD + FLY</text>
          <text x="813" y="1089" text-anchor="end">PAPER GLIDER KIT</text>
        </g>
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${stock}" />
        <text x="${x+21}" y="${y+65}" font-size="42" font-weight="bold" fill="#11265b" textLength="418" lengthAdjust="spacingAndGlyphs">K17 / 04 SHEETS</text>
      </g>
      <g transform="translate(${sx+mx} ${sy+my})">
        <rect width="${sw}" height="${sh}" fill="#f2613e" rx="28"/>
        <circle cx="105" cy="100" r="82" stroke="#ffe7cd" stroke-width="2" fill="none"/>
        <text x="105" y="87" text-anchor="middle" font-size="28" font-weight="bold" fill="#101f46">SERIES</text>
        <text x="105" y="144" text-anchor="middle" font-size="62" font-weight="bold" fill="#101f46">17</text>
      </g>
      ${guides ? `<g stroke-width="3" fill="none" stroke-dasharray="10 9">
        <rect x="${left}" y="${top}" width="${width-left-right}" height="${height-top-bottom}" stroke="#f7f2e1" opacity=".75"/>
        <rect x="${sx+mx-spec.gap}" y="${sy+my-spec.gap}" width="${sw+2*spec.gap}" height="${sh+2*spec.gap}" stroke="#ffd962"/>
        <rect x="${x+ix}" y="${y+iy}" width="${w}" height="${h}" stroke="${warning?'#ff3e45':'#16ccad'}" stroke-dasharray="none" stroke-width="6"/>
      </g>` : ''}
    </g>
    <path d="M0 -43V-9 M880 -43V-9 M0 1170V1203 M880 1170V1203" stroke="#4560ac" stroke-width="4" stroke-dasharray="8 6"/>
    <path d="M-45 0H-9 M889 0H925 M-45 1160H-9 M889 1160H925" stroke="#384458" stroke-width="3"/>
    </svg>`;
  }

  // Linear expansion of the limiting horizontal interval. Heights are schematic.
  function detail(spec,art,check) {
    const w=check.marks[0], [x,,width]=art.box, [sx]=spec.marks[0].box;
    const gap=sx+w.mark[0]-x-w.ink[0]-width;
    const start=184, end=start+gap*3.2;
    const need=start+spec.gap*3.2;
    const ink=gap>=spec.gap?'#126552':'#a63821';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 100" aria-hidden="true" font-family="Arial,sans-serif">
      <path fill="#2344ad" d="M0 37H${start}V86H0Z"/>
      <path fill="#f26c47" d="M${end} 37H440V86H${end}Z"/>
      <path d="M${start} 28V91 M${end} 28V91" stroke="#142642" stroke-width="1.6"/>
      <path d="M${need} 5V97" stroke="#17273c" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M${start} 29H${end}" stroke="${ink}" stroke-width="2.5"/>
      <text x="${start-5}" y="19" text-anchor="end" fill="${ink}" font-weight="bold" font-size="17">${mm(gap)} mm</text>
      <text x="${need+7}" y="19" font-size="13" fill="#26303f">2.0 mm</text>
      <text x="14" y="67" fill="white" font-weight="bold" font-size="15">K17</text>
      <text x="425" y="67" text-anchor="end" fill="#1c2036" font-weight="bold" font-size="15">17</text>
    </svg>`;
  }
  host.FoldlineArt = Object.freeze({ front,detail });
})(globalThis);
