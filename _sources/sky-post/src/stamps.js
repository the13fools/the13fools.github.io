// Two ink colours on perforated paper. Each little vignette matches a destination.
const art=[
  `<path d="M13 65q20-9 36 0t37-1v14H13Z" fill="currentColor"/>
  <path d="m37 68 5-29h16l5 29Z" fill="currentColor"/>
  <path d="M40 47h20l1 8H39Z" fill="#fff5d7"/>
  <path d="M38 39v-4h24v4M42 36V25h16v11M37 25l13-11 13 11Z" fill="currentColor"/>
  <path d="M45 27h10v7H45Z" fill="#ffd067"/><path d="M29 24v7m-4-3.5h8m37 10h8m-4-4v8" stroke="currentColor" stroke-width="2"/>`,
  `<circle cx="70" cy="32" r="12" fill="#ffcc61"/>
  <path d="M12 72Q35 43 88 68v10H12Z" fill="currentColor"/>
  <path d="M30 67 36 34l12-10 11 10 5 33" fill="currentColor"/>
  <g transform="translate(47 40) rotate(33)" fill="#fff5d7" stroke="currentColor" stroke-width="1.1">
  ${[0,90,180,270].map(a=>'<path transform="rotate('+a+')" d="M-2 1v-29H8v17L2-8v9Z"/>').join('')}
  <circle r="4"/></g>`,
  `<path d="M15 68Q35 58 85 58v19H15Z" fill="currentColor"/>
  <circle cx="40" cy="56" r="19" fill="currentColor"/><path d="M21 55h38v11H21Z" fill="currentColor"/>
  <path d="M20 54h40" stroke="#fff5d7" stroke-width="3"/>
  <path d="m38 39 20-16 10 12-19 14" fill="currentColor"/><path d="m54 21 15 18" stroke="currentColor" stroke-width="4"/>
  <path d="M27 20v10m-5-5h10m41 16v11m-5-6h10M45 12v7m-3-4h6" stroke="currentColor" stroke-width="2"/>`,
  `<circle cx="33" cy="32" r="15" fill="#ffab8f"/>
  <path d="M15 70Q43 53 85 62v17H15Z" fill="currentColor"/>
  <path d="M49 20 29 36h43L51 20ZM37 38h27v11H37Zm-2 7-12 8h55l-14-8ZM33 55h34v13H33Z" fill="currentColor"/>
  <path d="M50 15v9" stroke="currentColor" stroke-width="3"/><path d="M44 39h4v6h-4zm8 0h4v6h-4zm-5 17h7v9h-7z" fill="#fff5d7"/>`,
  `<circle cx="68" cy="27" r="10" fill="#ffc358"/>
  <path d="m12 71 30-53 13 23 8-7 25 37v7H12Z" fill="currentColor"/>
  <path d="m29 41 13-23 13 23-9-5-7 6-4-6Z" fill="white"/>
  <path d="m52 69 8-14h-4l9-16 9 16h-4l8 14Z" fill="#fff5d7"/>`,
  `<circle cx="68" cy="42" r="13" fill="#ffbd57"/><path d="M12 68q43-21 76 0v10H12Z" fill="currentColor"/>
  <path d="M55 63Q56 41 37 29q15 17 11 34" fill="currentColor"/>
  <path d="M39 29Q18 18 16 40l10-4 2-4 1 3 10-6Q16 35 26 54l5-9-1-4 3 1 6-13q5-17 23-7l-8 4-4-3 2 4ZM39 29Q34 10 21 15l6 7 4-1-1 4Zm0 0q25-6 24 13l-9-5-1-5-3 3Z" fill="currentColor"/>`
]
export function stamp(i,color,earned){
  const c=earned?color:'#88a1a6'
  const perforations=Array.from({length:12},(_,k)=>'<circle cx="'+(6+k*8)+'" cy="4" r="2.2"/><circle cx="'+(6+k*8)+'" cy="96" r="2.2"/><circle cy="'+(6+k*8)+'" cx="4" r="2.2"/><circle cy="'+(6+k*8)+'" cx="96" r="2.2"/>').join('')
  return `<svg viewBox="0 0 100 100" aria-hidden="true" style="color:${c}">
    <rect x="4" y="4" width="92" height="92" fill="currentColor" opacity="${earned?1:.42}"/>
    <g fill="#fff9e9">${perforations}</g>
    <rect x="10" y="10" width="80" height="65" fill="#fff7df"/>
    <rect x="12" y="12" width="76" height="60" fill="currentColor" opacity=".14"/>
    ${earned?art[i]:'<g stroke="currentColor" stroke-width="3" fill="none"><rect x="30" y="30" width="40" height="28" rx="4"/><path d="m32 33 18 14 18-14"/></g>'}
    <text x="51" y="88" text-anchor="middle" style="font:800 10px Nunito;letter-spacing:1.3px" fill="${earned?'#fff7df':'#476070'}">SKY POST</text>
  </svg>`
}
