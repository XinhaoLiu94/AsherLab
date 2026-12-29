'use strict';
const paths={
  flask:'M9 3h6M10 3v6L4 18a2 2 0 002 3h12a2 2 0 002-3l-6-9V3M7 14q2-2 5 0t5 0',
  blocks:'M4 4h6v2a2 2 0 104 0V4h6v6h-2a2 2 0 000 4h2v6h-6v-2a2 2 0 00-4 0v2H4v-6h2a2 2 0 100-4H4z',
  code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  folder:'M3 6a2 2 0 012-2h5l3 3h6a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18',
  settings:'M9.5 4 10 2h4l.5 2 2.5 1.5 2.2-.6 2 3.5-1.6 1.7v3.6l1.6 1.7-2 3.5-2.2-.6-2.5 1.5L14 22h-4l-.5-2.2L7 18.3l-2.2.6-2-3.5 1.6-1.7v-3.6L2.8 8.4l2-3.5 2.2.6L9.5 4z M15.5 12a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0',
  usb:'M8 3v6m8-6v6M5 9h14v3a7 7 0 01-14 0zM12 19v3',
  save:'M4 5a1 1 0 011-1h11l4 4v11a1 1 0 01-1 1H5a1 1 0 01-1-1zM8 4v6h8V4M8 20v-6h8v6',
  play:'M6 4.8a1 1 0 011.5-.9l12 7.2a1 1 0 010 1.8l-12 7.2a1 1 0 01-1.5-.9z',
  pause:'M8 5v14M16 5v14',stop:'M5 5h14v14H5z',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',
  tune:'M3 7h4M11 7h10M3 17h10m4 0h4M11 7a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0m7 10a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0',
  reset:'M4 10a8 8 0 118 10 8 8 0 01-7-4M4 4v6h6',
  chat:'M5 4h14a2 2 0 012 2v10a2 2 0 01-2 2H9l-5 3v-3a2 2 0 01-1-2V6a2 2 0 012-2zM7 11h.2m4.8 0h.2m4.8 0h.2',
  terminal:'M4 6l6 6-6 6m9 0h7',
  trash:'M4 6h16M9 6V3h6m-6 0h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  close:'M6 6l12 12M18 6L6 18',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  check:'M4 12l5 5L20 6',export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 11-6 0 3 3 0 016 0',
  sun:'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon:'M20 15a9 9 0 01-11-11 9 9 0 1011 11z',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 016 0c0 3-3 2-3 5m0 3h.1',
  chip:'M6 6h12v12H6zM9 3v3m6-3v3m-6 12v3m6-3v3M3 9h3m12 0h3M3 15h3m12 0h3M10 10h4v4h-4z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
};
function icon(name,size=20){
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='pause'?4:2)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
const miniArt={
  blink:'<path d="M15 29c0-5-6-6-6-14a11 11 0 0122 0c0 8-6 9-6 14" fill="#ffcf48" stroke="#bb7416"/><path d="M16 29h8v5l-4 2-4-2z" fill="#a1bac2" stroke="#45566c"/><path d="M20 28v-8m-3-3 3 3 3-3M3 13l2 1m30 0 2-1M5 24l2-1m26 0 2 1" stroke="#b36b0b"/><path d="M14 14q1-4 5-5" stroke="white"/>',
  say:'<path d="M12 15h19a5 5 0 015 5v14l-5-3H16a5 5 0 01-5-5z" fill="#97daff" stroke="#2875b2"/><path d="M4 12a6 6 0 016-6h14a6 6 0 016 6v8a6 6 0 01-6 6H12l-8 5z" fill="#5dacf9" stroke="#2867a4"/><path d="M11 14v2m12-2v2m-9 3q3 3 6 0" stroke="#fff"/>',
  dice:'<g transform="rotate(12 20 20)"><rect x="6" y="6" width="28" height="28" rx="7" fill="#b9a0fa" stroke="#6644ac"/><path d="M10 12q0-2 3-2h10" stroke="#e7ddff"/><path d="M14 15h.1m12 0h.1m-6 5h.1m-6 5h.1m12 0h.1" stroke-width="4.6" stroke="#fff"/></g>',
  timer:'<g transform="rotate(38 20 20)"><path d="m13 19-5 5v8l9-4h6l9 4v-8l-5-5" fill="#ff8269" stroke="#b14536"/><path d="M15 29Q9 11 20 3q11 8 5 26z" fill="#ffb19f" stroke="#bf503f"/><circle cx="20" cy="16" r="3.5" fill="#fff7ce" stroke="#bd4938"/><path d="M18 32l2 5 2-5" fill="#ffd177" stroke="#ef8b24"/></g>',
  color:'<path d="M4 28a16 16 0 0132 0" stroke="#ef717f" stroke-width="5"/><path d="M8 28a12 12 0 0124 0" stroke="#ffc455" stroke-width="5"/><path d="M12 28a8 8 0 0116 0" stroke="#41c69c" stroke-width="5"/><path d="M16 28a4 4 0 018 0" stroke="#738def" stroke-width="4"/><path d="M6 31h7m14 0h7" stroke="#91c7eb" stroke-width="6"/>'
};
function art(id,size=36){
  return '<svg viewBox="0 0 40 40" width="'+size+'" height="'+size+'" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+miniArt[id]+'</svg>';
}
