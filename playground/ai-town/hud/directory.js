// Draw the same coat, hairstyle and accessories used by the street figures.
export function portrait(style={}) {
  const {coat='#53796a',hair='#45352e',hairStyle,hat,glasses,scarf,headband,ribbon,moustache}=style;
  return `<svg class="fb2-portrait" viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" fill="#eeeae2"/>
    <g fill="${hair}">
      ${hairStyle==='ponytail'?'<ellipse cx="12" cy="28" rx="7" ry="11"/>':''}
      ${hairStyle==='bun'?'<circle cx="24" cy="10" r="8"/>':''}
      ${hairStyle==='bob'?'<rect x="8" y="14" width="32" height="21" rx="6"/>':''}
      <circle cx="24" cy="22" r="15"/>
    </g>
    <path d="M6 50Q7 34 24 34T42 50" fill="${coat}"/>
    <rect x="20" y="31" width="8" height="8" rx="4" fill="#e6a982"/>
    ${scarf?'<path d="M14 35Q24 40 34 35L24 43Z" fill="'+scarf+'"/>':''}
    <g fill="#ffd3a9"><circle cx="11" cy="26" r="3"/><circle cx="37" cy="26" r="3"/>
    <path d="M11 22Q21 20 24 14Q27 19 37 22V26C37 41 11 41 11 26Z"/></g>
    <g stroke="#38261e" stroke-width="2.5" stroke-linecap="round"><path d="M18 24v2m12-2v2"/></g>
    <path d="M21 31Q24 33 27 31" stroke="#a85742" fill="none" stroke-width="1.4" stroke-linecap="round"/>
    ${moustache?'<path d="M18 32q6-8 12 0" fill="#847e75"/>':''}
    ${glasses?'<g stroke="#3a332f" stroke-width="1.5" fill="'+(glasses==='round'?'none':'#403939')+'"><circle cx="18" cy="25" r="5"/><circle cx="30" cy="25" r="5"/><path d="M23 25h2"/></g>':''}
    ${hat?'<g fill="'+hat.color+'"><path d="M9 16Q10 4 24 4T39 16Z"/><rect x="'+(hat.type==='sunhat'?3:9)+'" y="14" width="'+(hat.type==='sunhat'?42:hat.type==='cap'?35:29)+'" height="5" rx="3"/></g>':''}
    ${hat?.band?'<path d="M10 13h28" stroke="'+hat.band+'" stroke-width="3"/>':''}
    ${headband?'<path d="M11 16Q24 2 37 16" fill="none" stroke="'+headband+'" stroke-width="3"/>':''}
    ${ribbon?'<path d="M6 9l11 9v-9L6 18Z" fill="'+ribbon+'"/>':''}
  </svg>`;
}

export function directory(root,styleOf) {
  const search=root.querySelector('[data-ref=residentSearch]');
  const list=root.querySelector('.fb2-directory-list');
  const empty=root.querySelector('[data-ref=noResidents]');
  const rows=new Map();
  let previous,selection,language;
  function update(people,selected,lang) {
    if (previous===people && selection===selected && language===lang) return;
    previous=people;
    selection=selected;
    language=lang;
    const query=search.value.trim().toLowerCase();
    let count=0;
    for (const [i,p] of people.entries()) {
      let row=rows.get(p.id);
      if(!row) {
        row=root.ownerDocument.createElement('button');
        row.type='button';
        row.dataset.resident=p.id;
        row.innerHTML=portrait(styleOf?.(p.id,p.age))+'<span><strong></strong><small></small></span>';
        rows.set(p.id,row);
      }
      if(list.children[i]!==row) list.insertBefore(row,list.children[i]||null);
      const label=p.name||p.id;
      const status=[p.action,p.place].filter(Boolean).join(' · ');
      const [name,detail]=row.lastElementChild.children;
      if(name.textContent!==label) name.textContent=label;
      if(detail.textContent!==status) detail.textContent=status;
      row.title=label+' · '+status;
      row.setAttribute('aria-current',String(p.id===selected));
      row.hidden=![label,p.id,status].join(' ').toLowerCase().includes(query);
      if(!row.hidden) count++;
    }
    while(list.children.length>people.length) list.lastElementChild.remove();
    empty.hidden=!!count;
  }
  search.oninput=()=>{
    const people=previous;
    previous=null;
    update(people||[],selection,language);
    list.scrollTop=0;
  };
  return update;
}
