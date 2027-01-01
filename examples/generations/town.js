// A little river panorama. The clock, windows, trees and walkers follow the save.
export function town(s, month, lang = 'zh') {
  const night = s.hour >= 19,
    dusk = s.hour >= 16,
    winter = [12, 1, 2].includes(month);
  const sky = night ? '#24365a' : dusk ? '#ef976f' : winter ? '#b5cddd' : '#85cbd2';
  const light = night ? '#f8cb7f' : '#405859';
  const greens = winter
    ? ['#859ca2', '#bcc4b9', '#e9eddf']
    : month >= 9
      ? ['#516f58', '#db783e', '#edb946']
      : ['#447365', '#8fad5b', '#c2cd71'];
  const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  function house(x, y, w, h, i) {
    const color = ['#ffe4ae', '#f9cc8a', '#ec9f74', '#f1e2bf', '#de8260'][i % 5];
    return `<g transform="translate(${x},${y - h})"><path fill="${color}" d="M0 0h${w}v${h}H0z"/><path fill="#743d37" d="M6 0v-18h6V0z"/><path fill="${i % 2 ? '#a34c35' : '#394f54'}" d="M-3 0l9-13h${w - 12}l9 13Z"/><path fill="#503a35" opacity=".22" d="M0 0h${w}v5H0zM${w * 0.7} 0h${w * 0.3}v${h}H${w * 0.7}z"/>
 ${repeat(Math.floor(h / 16), (j) => repeat(Math.floor(w / 12), (k) => `<rect x="${5 + 12 * k}" y="${6 + 16 * j}" width="5" height="9" rx="1" fill="${light}"/>`))}</g>`;
  }
  function tree(x, y, size, i) {
    return `<g transform="translate(${x} ${y}) scale(${size})"><path stroke="#4a453b" stroke-width="4" d="M0 0v-38"/><ellipse rx="18" ry="31" cy="-45" fill="${greens[i % 3]}"/><ellipse cx="-6" cy="-51" rx="12" ry="23" fill="#fff8c6" opacity=".17"/><path d="M0 -4v-45m0 19-10-13M0-25l9-14" stroke="#513f38" opacity=".55" stroke-width="2"/></g>`;
  }
  function person(x, y, scale, color, old) {
    return `<g transform="translate(${x} ${y}) scale(${scale})"><path stroke="#253d44" stroke-width="6" d="M-3 -18l-3 18M3 -18l3 18"/><path fill="${color}" d="M-10-16l3-24q7-6 14 0l4 24Z"/><circle cy="-49" r="9" fill="#e7a871"/><path fill="${old ? '#eee1c4' : '#303839'}" d="M-9-45q-4-17 10-15 12 0 8 15Z"/><rect x="-6" y="-37" width="13" height="16" rx="4" fill="#663728"/></g>`;
  }
  const aria =
    lang === 'en'
      ? `FreeBlock Town at ${night ? 'night' : dusk ? 'dusk' : 'daytime'}`
      : `小镇的${night ? '夜色' : dusk ? '黄昏' : '河畔'}`;
  return `<svg viewBox="0 0 1100 320" preserveAspectRatio="xMidYMax slice" aria-label="${aria}" role="img"><defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${night ? '#ab7168' : '#ffe2ae'}"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="${night ? '#435565' : '#68a7a2'}"/><stop offset="1" stop-color="${night ? '#273949' : '#306b71'}"/></linearGradient>
 <g id="bank">${repeat(29, (i) => house(100 + i * 36, 225, 34 + (i % 4) * 3, 30 + ((i * 17) % 41), i))}
 <g transform="translate(790 215)"><rect x="-21" y="-115" width="42" height="115" fill="#fcd398"/><path fill="#bd6849" d="M7 -115h14V0H7Z"/><path fill="#3b5051" d="M-26-114l19-28 7-32 7 32 19 28Z"/><circle cy="-92" r="14" fill="#fff2cb" stroke="#654b39" stroke-width="3"/>
 <path stroke="#554636" stroke-width="2" d="M0-92v-10M0-92v-8" /><path stroke="#554636" stroke-width="2.5" d="M0-92v-8" transform="rotate(${s.hour * 30} 0 -92)"/><path stroke="#774233" stroke-width="6" d="M-23-70h46"/>${repeat(3, (j) => `<rect x="${j * 11 - 14}" y="-59" width="6" height="28" fill="${light}" rx="3"/>`)}</g>
 ${repeat(24, (i) => tree(70 + i * 46, 227, 0.45 + ((i * 13) % 7) / 14, i))}<path d="M0 223H1100V233H0Z" fill="#60483a"/></g></defs>
 <path fill="url(#sky)" d="M0 0H1100V320H0Z"/><circle cx="646" cy="94" r="42" fill="#fff4c8"/>
 ${night ? repeat(52, (i) => `<circle cx="${(i * 173) % 1100}" cy="${(i * 41) % 122}" r="1" fill="#fff"/>`) : repeat(6, (i) => `<path transform="translate(${i * 206 - 80} ${55 + ((i * 31) % 64)})" d="M0 0q10-13 32-10 30-41 60-5 32-7 37 9L170 0Z" fill="#fff7e4" opacity=".75"/>`)}
 <path d="M0 174Q130 30 275 152T550 126Q610 80 733 175T943 107Q1000 46 1100 52V250H0Z" fill="#61999a" opacity=".57"/>
 <path d="M0 138Q190 71 370 181T680 162Q708 116 845 165T1100 67V257H0Z" fill="#42796c"/>
 <path d="M0 225H1100V320H0Z" fill="url(#water)"/><use href="#bank"/><use href="#bank" transform="translate(0 459) scale(1 -.97)" opacity=".23"/>
 ${repeat(85, (i) => `<rect x="${(i * 163) % 1100}" y="${235 + ((i * 27) % 85)}" width="${6 + ((i * 23) % 52)}" height="1.6" rx="1" fill="#ffebac" opacity="${i % 3 === 0 ? 0.52 : 0.23}"/>`)}
 <path d="M660 312Q670 237 760 308H776Q840 196 921 297H944Q1000 209 1100 278V216Q842 212 604 272V320Z" fill="#684e3e"/>
 <path d="M610 263Q875 195 1100 207" stroke="#ffc58b" stroke-width="10" fill="none"/>
 <path d="M610 247Q875 179 1100 191M610 256Q875 188 1100 200" stroke="#443b32" stroke-width="3" fill="none"/>
 ${repeat(19, (i) => `<path d="M${620 + i * 27} ${259 - 13 * i * 0.55 + 0.224 * i * i}v-20" stroke="#423b31" stroke-width="3"/>`)}
 ${tree(1050, 240, 2.7, 0)}${tree(1090, 265, 2.1, 1)}${tree(994, 255, 1.5, 2)}
 <path fill="#233f3d" d="M1100 228Q998 221 935 259T736 287Q666 279 595 320H1100Z"/>
 ${s.dead ? '' : person(810, 297, s.age < 12 ? 0.77 : 1.12, '#f8aa39', s.age > 60)}
 ${s.partner ? person(840, 296, 1.05, '#db6451', s.age > 60) : ''}
 ${s.child ? person(864, 295, Math.min(1, 0.4 + (s.age - s.child) / 25), '#b0c474', false) : ''}
 ${repeat(5, (i) => `<path transform="translate(${470 + i * 27} ${38 + i * i * 2})" d="M0 0q7-3 10 4 4-7 11-4" fill="none" stroke="#364e50" stroke-width="2"/>`)}
 ${night ? '<path d="M0 0H1100V320H0Z" fill="#111839" opacity=".26"/>' : ''}</svg>`;
}
