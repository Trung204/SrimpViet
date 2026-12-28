'use strict';
const $=id=>document.getElementById(id);
const paths={
 gear:'M9.4 4 10 2h4l.6 2 2.2 1.3 2.2-.4 2 3.4-1.5 1.8v3.8l1.5 1.8-2 3.4-2.2-.4-2.2 1.3-.6 2h-4l-.6-2-2.2-1.3-2.2.4-2-3.4 1.5-1.8v-3.8L3 8.3l2-3.4 2.2.4z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7l4 5-4 5-4-5z',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',next:'M5 6l6 6-6 6m8-12 6 6-6 6',close:'M6 6l12 12M6 18 18 6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.5 1.5m12.6 12.6 1.5 1.5M4.2 19.8l1.5-1.5M18.3 5.7l1.5-1.5',
 moon:'M20.8 14.6A9.5 9.5 0 0 1 9.4 3.2a9.4 9.4 0 1 0 11.4 11.4Z',
 pause:'M6 5h3v14H6zM15 5h3v14h-3z',play:'M6 4l13 8-13 8Z',fast:'M3 5l8 7-8 7ZM13 5l8 7-8 7Z',
 thermo:'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0Zm3-5v10m5-12h2m-2 4h1',
 drop:'M12 2Q4.8 11 4.8 15a7.2 7.2 0 0 0 14.4 0Q19.2 11 12 2Zm-3.6 13q.3 2.5 2.3 3',
 waves:'M2 7q2.5 2.5 5 0t5 0 5 0 5 0M2 12q2.5 2.5 5 0t5 0 5 0 5 0M2 17q2.5 2.5 5 0t5 0 5 0 5 0',
 plant:'M12 22v-9C12 5 17 5 22 3c0 10-4 12-10 12M12 20C4 20 2 16 2 10c8 .3 10 4 10 10M12 15l5-6M12 20l-5-5',
 shrimp:'M3 10c0-4 4-5 9-5s10 4 10 9c0 4-4 6-9 6l-4 2v-6l4 2c6-1 4-7-1-7H2l1-1Zm7-5v6m6-5-2 5m6-2-4 3m6 3h-5M7 8h.2M6 6C5 3 3 3 1 3m7 9-2 2m6-2-2 2',
 shop:'M3 9l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM4 12v9h16v-9M9 21v-6h6v6M10 3 9 9m5-6 1 6',
 feed:'M2 13h20q-1 7-10 7T2 13ZM7 9a.8.8 0 1 1 0-1.6A.8.8 0 1 1 7 9M14 4a.8.8 0 1 1 0-1.6A.8.8 0 1 1 14 4m2.8 5.8a.8.8 0 1 1 0-1.6.8.8 0 1 1 0 1.6M11 10h.1',
 book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15M5.5 9q2-.3 3.2.3M5.5 13q2-.3 3.2.3',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',camera:'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 eye:'M1.5 12Q12-4 22.5 12 12 28 1.5 12ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',check:'M4 12l5 5L20 6',
 heart:'M12 21 3 12C-3 4 7 0 12 6c5-6 15-2 9 6Z',
 tank:'M2 4h20v16H2ZM2 9q3-2 7 0t7 0 6 0', spark:'M10 4q0 8 8 8-8 0-8 8 0-8-8-8 8 0 8-8Zm9-3v6m-3-3h6m-3 12v6m-3-3h6',
 sound:'M11 4 5 9H2v6h3l6 5zM15 8q5 4 0 8m3-11q8 7 0 14',
 arrow:'M3 12h18m-6-6 6 6-6 6',badge:'M6 3h12v5c0 10-12 10-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5M8 21h8'
};
function ico(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause','fast'].includes(n)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=ico(i.dataset.icon));
const logo='<svg viewBox="0 0 50 46" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"><path d="M5 20Q10 8 26 10C48 13 54 38 28 39l-8 4 1-6-6-4 12 1C42 32 30 20 19 22L2 24l3-4ZM22 10l-3 12m13-10-6 10m14-5-9 8m13 2-10 2m7 6-9-3M11 14Q4 2 24 3M9 15Q6 8 2 8M16 23l-5 5m12-6-5 5m10-3-4 5"/><circle cx="12" cy="18" r="1.6" fill="currentColor" stroke="none"/></svg>';
$('logo').innerHTML=logo;
