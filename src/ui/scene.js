function hardware(){
  const pins=Array.from({length:15},(_,i)=>'<g transform="translate(0 '+(20+i*13.2)+')"><rect x="8" y="-4" rx="2" width="8" height="8" fill="#ecc268"/><circle cx="12" r="2.35" fill="#153438"/></g>').join('');
  return `<svg class="scene" viewBox="0 0 566 344" aria-label="ESP32 和小灯的效果示意图">
  <defs>
    <linearGradient id="pcb" x2=".7" y2="1"><stop stop-color="#247775"/><stop offset="1" stop-color="#154144"/></linearGradient>
    <linearGradient id="can" x2=".55" y2="1"><stop stop-color="#fffefa"/><stop offset=".52" stop-color="#dae9ec"/><stop offset=".53" stop-color="#c7d9de"/><stop offset="1" stop-color="#afc9d2"/></linearGradient>
    <linearGradient id="glass" x2=".35" y2="1"><stop stop-color="#fffcd6"/><stop offset=".5" stop-color="var(--light,#ffdf59)"/><stop offset="1" stop-color="var(--edge,#ffb327)"/></linearGradient>
    <radialGradient id="halo"><stop stop-color="var(--light,#ffdb4c)" stop-opacity=".75"/><stop offset="1" stop-color="var(--light,#ffdb4c)" stop-opacity="0"/></radialGradient>
    <filter id="shadow" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#3d7978" flood-opacity=".21"/></filter>
    <path id="spark" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z"/>
  </defs>
  <g fill="#ffc952"><use href="#spark" x="86" y="94"/><use href="#spark" x="297" y="60"/><use href="#spark" x="492" y="247"/></g>
  <g fill="#63c9bb"><use href="#spark" x="95" y="248"/><use href="#spark" x="479" y="69"/><circle cx="59" cy="155" r="3"/><circle cx="314" cy="261" r="3"/><circle cx="513" cy="125" r="3"/></g>
  <g stroke-linecap="round" fill="none"><path stroke="#7e9eab" stroke-width="21" d="M222 290Q235 337 155 337T-240 450"/><path stroke="#fafdfd" stroke-width="15" d="M222 290Q235 337 155 337T-240 450"/>
  <g class="wires" stroke-width="7"><path d="M271 197C317 194 313 299 376 278Q396 271 396 222" stroke="#fc8468"/><path d="M276 223C306 220 327 319 383 297Q416 289 416 221" stroke="#395165"/></g></g>
  <g transform="translate(120 44) rotate(-10 78 118)" filter="url(#shadow)">
    <rect x="0" y="6" width="156" height="235" rx="16" fill="#143239"/><rect width="156" height="235" rx="16" fill="url(#pcb)" stroke="#123d3e" stroke-width="3"/>
    <rect x="6" y="8" width="144" height="219" rx="10" fill="none" stroke="#77b6a6" opacity=".48"/>
    <path d="M30 12h96v45H30z" fill="#173840"/><path d="M39 46V21h11v17h10V21h11v17h10V21h11v17h10V21h13v25" fill="none" stroke="#e2bb6a" stroke-width="3.2"/>
    <g fill="none" stroke="#6db9a6" stroke-width="1.4"><path d="M17 138h18l27 31v36m-45-34h19l9 11v35H34m74-70v17l18 17h13m-60-17v22l9 9v20m36-94v26l13 12"/></g>
    ${pins}<g transform="translate(132)">${pins}</g>
    <g fill="#f0d392">${Array.from({length:10},(_,i)=>'<rect x="25" width="106" y="'+(53+9*i)+'" height="4" rx="1"/>').join('')}</g>
    <rect x="30" y="48" width="96" height="105" rx="7" fill="#819fa6" stroke="#133639" stroke-width="3"/><rect x="31" y="47" width="94" height="101" rx="7" fill="url(#can)" stroke="#f8ffff" stroke-width="2"/>
    <path d="M43 58h27M43 64h11" stroke="#a1b8c2" stroke-width="2"/><text x="78" y="104" font-family="Arial,sans-serif" font-size="20" text-anchor="middle" font-weight="900" fill="#355963">ESP32</text>
    <g fill="#408c73"><path d="M78 85Q78 69 92 69Q92 85 78 85M78 85Q64 85 64 72Q78 72 78 85"/></g>
    <g stroke="#819ca5" stroke-width="1.6"><path d="M43 129h35m-35 5h22m30-6h18m-18 5h18"/></g>
    <rect x="64" y="164" width="28" height="24" rx="3" fill="#112d33" stroke="#93aa9a" stroke-width="3"/>
    <g fill="#b6c9c2"><rect x="26" y="199" width="21" height="20" rx="4"/><rect x="109" y="199" width="21" height="20" rx="4"/></g>
    <g fill="#142d36"><circle cx="36.5" cy="209" r="7"/><circle cx="119.5" cy="209" r="7"/></g>
    <rect x="32" y="165" width="11" height="6" rx="1" fill="#ff9471"/><rect class="led" x="109" y="163" width="12" height="8" rx="2" fill="#ffe360"/>
    <path d="M101 180h24m-96 0h20" stroke="#ecbc7e" stroke-width="4"/>
    <rect x="55" y="204" width="46" height="33" fill="url(#can)" stroke="#233a42" stroke-width="3" rx="4"/>
    <rect x="59" y="230" width="38" height="37" rx="6" fill="#f8fcfc" stroke="#7397a4" stroke-width="3"/><path d="M70 254h16m-16-6h16" stroke="#afc8d0" stroke-width="3"/>
    <circle cx="144" cy="165" r="5" fill="#fb896b"/><circle cx="144" cy="191" r="5" fill="#839aa6"/>
  </g>
  <g id="lamp">
    <circle class="shine" cx="406" cy="143" r="132" fill="url(#halo)"/>
    <g filter="url(#shadow)" stroke-linejoin="round">
    <rect x="389" y="195" width="34" height="39" rx="13" fill="#597381" stroke="#355263" stroke-width="4"/>
    <path class="bulb" d="M381 199C380 175 350 173 350 132A56 56 0 01462 132C462 172 433 176 431 199Z" fill="url(#glass)" stroke="#ec9321" stroke-width="4.5"/>
    <path d="M366 124Q369 102 392 93" fill="none" stroke="white" opacity=".88" stroke-width="9" stroke-linecap="round"/>
    <g fill="url(#can)" stroke="#385466" stroke-width="3.5"><rect x="381" y="206" width="50" height="15" rx="7"/><rect x="377" y="193" width="58" height="15" rx="7"/></g></g>
    <g fill="#503b2d" class="awake"><ellipse cx="387" cy="139" rx="4.6" ry="6.5"/><ellipse cx="425" cy="139" rx="4.6" ry="6.5"/><path d="M399 147q7 10 14 0" fill="none" stroke="#503b2d" stroke-width="4.2" stroke-linecap="round"/>
    <g fill="#ff9567"><ellipse cx="378" cy="151" rx="8" ry="4.5"/><ellipse cx="434" cy="151" rx="8" ry="4.5"/></g></g>
    <path class="sleep" d="M381 141q6 7 12 0m26 0q6 7 12 0m-29 12h8" fill="none" stroke="#537485" stroke-width="4" stroke-linecap="round"/>
    <path class="shine" d="M406 57V38m-53 38-14-16m-7 62-21-3m30 57-15 9m133-109 14-16m7 62 21-3m-30 57 15 9" stroke="var(--edge,#ffb327)" stroke-linecap="round" stroke-width="7"/>
  </g></svg>`;
}
