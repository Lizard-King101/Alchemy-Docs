(() => {
  'use strict';
  const data = window.CODEX_GRAPH_DATA;
  const canvas = document.getElementById('graph');
  const ctx = canvas.getContext('2d');
  const details = document.getElementById('details');
  const search = document.getElementById('search');
  const branchSelect = document.getElementById('branch');
  const tierSelect = document.getElementById('tier');
  document.getElementById('version').textContent = `v${data.meta.version}`;

  const branchMap = new Map(data.branches.map(b => [b.id,b]));
  data.branches.forEach(b => { const o=document.createElement('option'); o.value=b.id; o.textContent=b.name; branchSelect.appendChild(o); });
  document.getElementById('legend').innerHTML = data.branches.map(b => `<div class="legend-row"><span class="swatch" style="background:${b.color}"></span>${b.name}</div>`).join('') + '<div class="legend-row">◇ reaction &nbsp; ○ compound &nbsp; ⋯ catalyst</div>';

  function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)} return h>>>0; }
  const nodes=[]; const nodeMap=new Map(); const edges=[];
  const branchIndex=new Map(data.branches.map((b,i)=>[b.id,i]));
  function addNode(n){ nodes.push(n); nodeMap.set(n.key,n); }
  data.compounds.forEach(c => {
    const bi=branchIndex.get(c.branch_ids[0]) ?? 0, h=hash(c.id);
    addNode({key:`c:${c.id}`,type:'compound',record:c,x:(bi-2)*260+(h%120),y:(c.progression.minimum_tier-2.5)*150+((h>>8)%100),vx:0,vy:0,r:9});
  });
  data.reactions.forEach(r => {
    const bi=branchIndex.get(r.branch_id) ?? 0, h=hash(r.id);
    addNode({key:`r:${r.id}`,type:'reaction',record:r,x:(bi-2)*260+((h%120)-60),y:(r.progression.minimum_tier-2.5)*150+(((h>>8)%100)-50),vx:0,vy:0,r:7});
    r.reactants.forEach(p=>edges.push({a:`c:${p.compound_id}`,b:`r:${r.id}`,kind:'reactant'}));
    r.products.forEach(p=>edges.push({a:`r:${r.id}`,b:`c:${p.compound_id}`,kind:'product'}));
    (r.catalysts||[]).forEach(p=>edges.push({a:`c:${p.compound_id}`,b:`r:${r.id}`,kind:'catalyst'}));
  });

  let width=0,height=0,dpr=1,scale=.72,panX=0,panY=0,selected=null,hovered=null,dragNode=null,panning=false,lastX=0,lastY=0;
  function resize(){ const rect=canvas.getBoundingClientRect(); dpr=devicePixelRatio||1; width=rect.width;height=rect.height;canvas.width=Math.max(1,Math.floor(width*dpr));canvas.height=Math.max(1,Math.floor(height*dpr));ctx.setTransform(dpr,0,0,dpr,0,0); }
  addEventListener('resize',resize); resize();
  function visible(n){ const b=branchSelect.value, t=+tierSelect.value; const nb=n.type==='compound'?n.record.branch_ids:n.record.branch_id; return (b==='all'||(Array.isArray(nb)?nb.includes(b):nb===b)) && n.record.progression.minimum_tier<=t; }
  function screen(n){ return {x:width/2+panX+n.x*scale,y:height/2+panY+n.y*scale}; }
  function world(x,y){ return {x:(x-width/2-panX)/scale,y:(y-height/2-panY)/scale}; }

  // A small deterministic force pass. Branch and tier anchors keep the graph readable.
  for(let iter=0;iter<260;iter++){
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy+40,force=850/d2,inv=1/Math.sqrt(d2);a.vx-=dx*inv*force;a.vy-=dy*inv*force;b.vx+=dx*inv*force;b.vy+=dy*inv*force;
    }
    edges.forEach(e=>{const a=nodeMap.get(e.a),b=nodeMap.get(e.b),dx=b.x-a.x,dy=b.y-a.y,d=Math.max(1,Math.hypot(dx,dy)),target=e.kind==='catalyst'?135:95,k=(d-target)*.003; a.vx+=dx/d*k;a.vy+=dy/d*k;b.vx-=dx/d*k;b.vy-=dy/d*k;});
    nodes.forEach(n=>{const bid=n.type==='compound'?n.record.branch_ids[0]:n.record.branch_id,bi=branchIndex.get(bid)||0,ax=(bi-2)*250,ay=(n.record.progression.minimum_tier-2.5)*145;n.vx+=(ax-n.x)*.0008;n.vy+=(ay-n.y)*.0012;n.vx*=.84;n.vy*=.84;n.x+=n.vx;n.y+=n.vy;});
  }

  function draw(){ctx.clearRect(0,0,width,height);const term=search.value.trim().toLowerCase();
    ctx.lineWidth=1;
    edges.forEach(e=>{const a=nodeMap.get(e.a),b=nodeMap.get(e.b);if(!visible(a)||!visible(b))return;const A=screen(a),B=screen(b);ctx.beginPath();ctx.setLineDash(e.kind==='catalyst'?[4,4]:[]);ctx.strokeStyle=e.kind==='catalyst'?'#9f9a65':'#3b4352';ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();ctx.setLineDash([]);});
    nodes.forEach(n=>{if(!visible(n))return;const p=screen(n),rec=n.record,matched=!term||rec.id.includes(term)||rec.name.toLowerCase().includes(term),focus=n===selected||n===hovered;ctx.globalAlpha=matched?1:.18;const b=branchMap.get(n.type==='compound'?rec.branch_ids[0]:rec.branch_id);ctx.fillStyle=n.type==='compound'?(b?.color||'#788'):'#111822';ctx.strokeStyle=focus?'#fff':'#9aa5b7';ctx.lineWidth=focus?2:1;ctx.beginPath();if(n.type==='compound'){ctx.arc(p.x,p.y,(n.r+(focus?2:0))*Math.max(.75,scale),0,Math.PI*2);}else{const r=(n.r+(focus?2:0))*Math.max(.75,scale);ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r);ctx.lineTo(p.x-r,p.y);ctx.closePath();}ctx.fill();ctx.stroke();const showLabel=focus||(term&&matched)||(n.type==='compound'?scale>.68:scale>1.05);if(showLabel){ctx.fillStyle='#e8ebf2';ctx.font=`${focus?12:10}px system-ui`;ctx.textAlign='center';ctx.fillText(rec.name,p.x,p.y+18);}ctx.globalAlpha=1;});
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  function nearest(x,y){let best=null,bd=18;nodes.forEach(n=>{if(!visible(n))return;const p=screen(n),d=Math.hypot(p.x-x,p.y-y);if(d<bd){best=n;bd=d}});return best;}
  function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));}
  function show(n){selected=n;if(!n){details.innerHTML='<h1>Reaction map</h1><p>Click a node to inspect it.</p>';return;}const r=n.record,b=branchMap.get(n.type==='compound'?r.branch_ids[0]:r.branch_id);let html=`<h1>${esc(r.name)}</h1><div><span class="pill">${n.type}</span><span class="pill">tier ${r.progression.minimum_tier}</span><span class="pill">${esc(r.maturity)}</span></div><p>${esc(r.description)}</p>`;
    if(n.type==='compound'){html+=`<h2>Identity</h2><p><code>${esc(r.id)}</code><br>Family: ${esc(r.family_id)}<br>Role: ${esc(r.role)}<br>Branch: <span class="swatch" style="background:${b?.color}"></span>${esc(b?.name)}</p>`;html+=`<h2>Effects</h2>${Object.keys(r.effects).length?'<ul>'+Object.entries(r.effects).map(([k,v])=>`<li>${esc(k)}: ${v}</li>`).join('')+'</ul>':'<p class="muted">No direct effect contribution.</p>'}`;html+=`<h2>Phase affinity</h2><p>Water ${r.phase_affinity.water} · Spirit ${r.phase_affinity.ethanol} · Oil ${r.phase_affinity.oil}<br>Volatility ${r.physical.volatility}</p>`;html+=`<h2>Network</h2><p>Produced by: ${r.incoming.map(x=>`<code>${esc(x)}</code>`).join(', ')||'source/reagent'}<br>Consumed by: ${r.outgoing.map(x=>`<code>${esc(x)}</code>`).join(', ')||'terminal'}<br>Catalyzes: ${r.catalyzes.map(x=>`<code>${esc(x)}</code>`).join(', ')||'none'}</p>`;}else{const t=r.conditions?.temperature_c||{};html+=`<h2>Reaction</h2><p><code>${esc(r.id)}</code><br>Kind: ${esc(r.kind)}<br>Locus: ${esc(r.locus)}<br>Temperature: ${t.minimum} → optimum ${t.optimum}${t.maximum==null?'':` → ${t.maximum}`} °C</p>`;html+=`<h2>Reactants</h2><ul>${r.reactants.map(p=>`<li>${p.coefficient} × <code>${esc(p.compound_id)}</code></li>`).join('')}</ul><h2>Products</h2><ul>${r.products.map(p=>`<li>${p.coefficient} × <code>${esc(p.compound_id)}</code></li>`).join('')}</ul>`;if(r.catalysts?.length)html+=`<h2>Catalysts</h2><ul>${r.catalysts.map(p=>`<li><code>${esc(p.compound_id)}</code> ×${p.rate_multiplier}</li>`).join('')}</ul>`;html+=`<h2>Observation</h2><p>${esc(r.presentation?.observation)}</p>`;}details.innerHTML=html;}
  canvas.addEventListener('mousedown',e=>{lastX=e.offsetX;lastY=e.offsetY;dragNode=nearest(lastX,lastY);panning=!dragNode;canvas.classList.add('dragging');if(dragNode)show(dragNode);});
  addEventListener('mouseup',()=>{dragNode=null;panning=false;canvas.classList.remove('dragging');});
  canvas.addEventListener('mousemove',e=>{hovered=nearest(e.offsetX,e.offsetY);if(dragNode){const w=world(e.offsetX,e.offsetY);dragNode.x=w.x;dragNode.y=w.y;}else if(panning){panX+=e.offsetX-lastX;panY+=e.offsetY-lastY;}lastX=e.offsetX;lastY=e.offsetY;});
  canvas.addEventListener('click',e=>{const n=nearest(e.offsetX,e.offsetY);if(n)show(n);});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const before=world(e.offsetX,e.offsetY);scale=Math.max(.25,Math.min(2.4,scale*Math.exp(-e.deltaY*.001)));const after=world(e.offsetX,e.offsetY);panX+=(after.x-before.x)*scale;panY+=(after.y-before.y)*scale;},{passive:false});
  document.getElementById('reset').addEventListener('click',()=>{scale=.72;panX=0;panY=0;search.value='';branchSelect.value='all';tierSelect.value='5';show(null);});
})();
