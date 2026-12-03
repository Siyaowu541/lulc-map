"use strict";
const el=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const core=CoverageCore;
let data,footprints,map,countries,coverage,adminData,adminLayer,chosen=null,active=[],activeFeatures=[],renderedLayers=[],year=null;
let statsTimer;
const initial=Number(new URLSearchParams(location.search).get('year'));if(new URLSearchParams(location.search).has('year')&&Number.isInteger(initial)&&initial>=2000&&initial<=2026)year=initial;
if(new URLSearchParams(location.search).get('year')==='all')year=null;
const countryCodes=p=>[...new Set([...p.regions.flatMap(k=>data.regions[k]?.countries||[]),...(p.geoUnits||[]).map(u=>u.country).filter(Boolean)])];
const precisionLabel={footprint:'Image study area',tile:'Published study tiles',boundary:'Named regional boundary',study:'Approximate study region',digitized:'Approximate outline from paper figure'};
function areaDetail(q){if(q.precision==='footprint'){const n=q.detail.match(/^(\d+) aerial patches/),dates=q.detail.match(/Acquisition dates ([\d-]+) to ([\d-]+)/);return `${n?n[1]+' aerial image patches. ':''}${dates?'Acquired '+dates[1]+(dates[1]===dates[2]?'':' to '+dates[2])+'. ':''}Image bounds reconstructed from official coordinates.`;}return precisionLabel[q.precision]+'. '+q.detail;}
function setYear(value){year=value;chosen=null;el('year-range').value=value??2020;el('year-select').value=value??'all';el('all-years').classList.toggle('active',value===null);el('previous').disabled=value===null||value===2000;el('next').disabled=value===null||value===2026;const u=new URL(location.href);u.searchParams.set('year',value??'all');history.replaceState(null,'',u);render();el('papers').scrollTop=0;}
function setChosen(value){chosen=value;renderList();renderCountryStyles();highlightFeatures();renderRegionCounts();el('papers').scrollTop=0;}
function worldView(){map.stop();map.fitBounds([[-60,-180],[80,180]],{padding:[12,24],maxZoom:1.5,animate:false});}
function matchingList(){if(!chosen)return active;if(chosen.type==='feature')return active.filter(p=>chosen.paperIds.includes(p.id));if(chosen.type==='globals')return active.filter(p=>p.globalMap);if(chosen.type==='country')return active.filter(p=>countryCodes(p).includes(chosen.id)||p.globalMap);return active;}
function renderList(){
 const papers=matchingList();el('paper-total').textContent=data.papers.length.toLocaleString('en-US');el('paper-filtered').textContent=papers.length.toLocaleString('en-US');el('area').textContent=chosen?.name||'Worldwide';el('clear-area').hidden=!chosen;
 el('count').textContent=year===null?'Study areas · all result years':`Study areas with results for ${year}`;
 el('selection-detail').hidden=!chosen?.detail;el('selection-detail').textContent=chosen?.detail||'';
 el('papers').innerHTML=papers.map(p=>{
  const paperShapes=activeFeatures.filter(f=>f.properties.paperIds.includes(p.id)),canLocate=paperShapes.length>0;
  const boundaryNote=paperShapes.some(f=>['study','digitized'].includes(f.properties.precision))?'Map outline: approximate study region. Click the area for boundary details.':'';
  const quality=p.dateQuality==='unknown'?'Result years not reported':p.dateQuality==='mixed'?'Mixed-year inputs; not an annual sequence':p.dateQuality==='approximate'?'Approximate baseline year':'';
 const missing=(!p.globalMap&&!canLocate)?(p.studyAreaReviewed?'A usable geographic boundary has not been recovered.':'Local boundary awaits source review; named scope is shown above.'):'';
  return `<article class="paper" data-paper-id="${p.id}"><div class="paper-top"><span class="paper-id">PAPER ${String(p.id).padStart(2,'0')}</span><span class="badge study-badge">${p.collection?'New batch':'Land-cover study'}</span></div><h3>${esc(p.title)}</h3><div class="byline">${esc(p.author)} · Published ${p.year}</div><div class="paper-meta"><span>Results: ${esc(p.resultYears)}</span><span>${esc(p.resolution)}</span></div><p class="paper-scope">${esc(p.scope)}</p><p class="paper-scope">${esc(p.frequency)}</p>${[quality,p.coverageNote,boundaryNote,missing].filter(Boolean).map(t=>`<p class="paper-note">${esc(t)}</p>`).join('')}<div class="paper-actions">${p.pdf?`<a target="_blank" rel="noopener" href="${esc(p.pdf)}">Read paper ↗</a>`:`<span>PDF link pending</span>`}${canLocate?`<button class="locate-paper" data-locate="${p.id}">Locate on map →</button>`:''}</div></article>`;
 }).join('')||'<div class="empty-list">No mapped study results in this collection match this selection.<br>Try another year, enable mixed-year results, or choose All years. An empty map does not mean the area has never been studied.</div>';
 el('papers').querySelectorAll('[data-locate]').forEach(b=>b.onclick=()=>locatePaper(Number(b.dataset.locate)));
}
function renderCountryStyles(){const globals=active.some(p=>p.globalMap);countries.setStyle(f=>({color:chosen?.type==='country'&&chosen.id===f.properties.code?'#ffe59a':'#d9e3dc',weight:chosen?.type==='country'&&chosen.id===f.properties.code?2:.45,fillColor:chosen?.type==='country'&&chosen.id===f.properties.code?'#ffe59a':'#a7bed4',fillOpacity:chosen?.type==='country'&&chosen.id===f.properties.code?.18:globals?.035:0}));}
function locatePaper(id){const features=activeFeatures.filter(f=>f.properties.paperIds.includes(id));const layer=L.geoJSON(features);if(layer.getBounds().isValid())map.fitBounds(layer.getBounds().pad(.12),{maxZoom:11,animate:!matchMedia('(prefers-reduced-motion: reduce)').matches});setChosen({type:'feature',paperIds:[id],name:`Paper ${id}`,detail:[data.papers.find(p=>p.id===id).scope,...new Set(features.map(f=>areaDetail(f.properties)))].join(' ')});}
function addCoverage(){
 coverage.clearLayers();renderedLayers=[];
 for(const f of activeFeatures){
 const papers=core.featurePapers(f,active,year),q=f.properties,approx=['study','digitized'].includes(q.precision),colour=approx?'#e7a44b':'#42d6a0';
  const broad=papers.some(p=>['country','continent'].includes(p.studyScale));
  const style={color:colour,weight:approx?1.5:1.2,fillColor:colour,fillOpacity:broad?.035:approx?.1:q.precision==='tile'?.12:.17,dashArray:approx?'6 4':null,bubblingMouseEvents:false};
  const shape=L.geoJSON(f,{style,pointToLayer:(_f,ll)=>L.circleMarker(ll,{...style,radius:6,weight:1.5,fillOpacity:.95,color:'#fff',className:'map-point'}),onEachFeature:(_f,l)=>{
   l.bindTooltip(`<strong>${esc(q.name)}</strong><small>${esc(precisionLabel[q.precision])}</small><small>${year!==null?'Study results for '+year:q.years?'Result / reference years: '+q.years.join(', '):'Paper study area'}</small>`);
   renderedLayers.push({layer:l,properties:q,style:{...style,...(q.precision==='locator'?{fillOpacity:.95,color:'#fff',weight:1.5}:{} )}});
   l.on('click',e=>{L.DomEvent.stopPropagation(e);const hits=activeFeatures.filter(x=>core.pointInGeometry([e.latlng.lng,e.latlng.lat],x.geometry)),ids=[...new Set([...hits.flatMap(x=>core.featurePapers(x,active,year).map(p=>p.id)),...active.filter(p=>p.globalMap).map(p=>p.id)])];setChosen({type:'feature',key:q.key,name:q.name,paperIds:ids.length?ids:papers.map(p=>p.id),detail:areaDetail(q)});if(l.getBounds&&map.getZoom()<7)map.fitBounds(l.getBounds().pad(.3),{maxZoom:10});});
  }});shape.addTo(coverage);
 }
}
function highlightFeatures(){for(const {layer,properties:q,style}of renderedLayers){const selected=chosen?.type==='feature'&&(chosen.key?chosen.key===q.key:q.paperIds.some(id=>chosen.paperIds.includes(id)));layer.setStyle(selected?{...style,color:'#ac6c16',fillColor:'#f5d074',fillOpacity:q.precision==='locator'?1:.4,weight:2.5}:style);if(selected)layer.bringToFront();}}
function render(){
 active=core.activePapers(data.papers,year,el('mixed-years').checked);
 activeFeatures=footprints.features.filter(f=>['Polygon','MultiPolygon'].includes(f.geometry.type)&&core.featurePapers(f,active,year).length);
 el('map-year').textContent=year===null?'All years':year;el('map-matches').textContent=' · Study areas';
 const unknown=data.papers.filter(p=>!p.years.length).length,mixed=data.papers.filter(p=>p.dateQuality==='mixed'&&p.years.includes(year)).length;
 el('year-context').textContent=year===null?'All study-result years; publication dates do not filter the map.':'Showing results for '+year+', including papers published later. Unknown result years appear under All years.';
 const globals=active.filter(p=>p.globalMap),n=core.globalProductCount(active);
 el('global-summary').innerHTML=n?`<button id="show-globals">Global studies · ${globals.length} papers<span>Counted separately from regional numbers.</span></button>`:'';
 if(n)el('show-globals').onclick=()=>setChosen({type:'globals',name:'Global mapping studies',detail:'Global research domains include thematic mapping, such as mangroves and urban land. Pale blue does not imply reference samples at every location. Two GLC_FCS30D papers describe one product.'});
 el('map-empty').hidden=activeFeatures.length>0||n>0;
 const counts=Array.from({length:27},(_,i)=>core.activePapers(data.papers,2000+i,el('mixed-years').checked).length),max=Math.max(...counts,1);
 el('year-bars').querySelectorAll('button').forEach((b,i)=>{b.classList.toggle('active',year===Number(b.dataset.year));b.classList.toggle('zero',counts[i]===0);b.style.height=Math.max(3,counts[i]/max*31)+'px';b.setAttribute('aria-label',String(2000+i));b.title=String(2000+i);});
 addCoverage();renderCountryStyles();renderList();renderRegionCounts();
}
function setupTimeline(){
 el('year-select').innerHTML='<option value="all">All years</option>'+Array.from({length:27},(_,i)=>`<option value="${2000+i}">${2000+i}</option>`).join('');
 const counts=Array.from({length:27},(_,i)=>core.activePapers(data.papers,2000+i,false).length),max=Math.max(...counts,1);
 el('year-bars').innerHTML=counts.map((n,i)=>`<button data-year="${2000+i}" class="${n?'':'zero'}" style="height:${Math.max(3,n/max*31)}px" title="${2000+i}" aria-label="${2000+i}"></button>`).join('');
 el('year-bars').querySelectorAll('button').forEach(b=>b.onclick=()=>setYear(Number(b.dataset.year)));
 el('year-range').oninput=e=>setYear(Number(e.target.value));el('year-select').onchange=e=>setYear(e.target.value==='all'?null:Number(e.target.value));
 el('previous').onclick=()=>setYear(Math.max(2000,year-1));el('next').onclick=()=>setYear(Math.min(2026,year+1));el('all-years').onclick=()=>setYear(null);
 el('mixed-years').onchange=()=>{chosen=null;render();};el('clear-area').onclick=()=>setChosen(null);el('reset-map').onclick=()=>{setChosen(null);worldView();};
}
let countLayer;
function regionAnchor(feature){
 const polygons=feature.geometry.type==='Polygon'?[feature.geometry.coordinates]:feature.geometry.coordinates;
 const ring=polygons.map(p=>p[0]).sort((a,b)=>Math.abs(ringArea(b))-Math.abs(ringArea(a)))[0];
 if(!ring?.length)return null;
 const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),center=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];
 if(core.pointInGeometry(center,feature.geometry))return L.latLng(center[1],center[0]);
 const average=[xs.reduce((a,b)=>a+b,0)/xs.length,ys.reduce((a,b)=>a+b,0)/ys.length];
 if(core.pointInGeometry(average,feature.geometry))return L.latLng(average[1],average[0]);
 const point=ring.reduce((best,p)=>Math.hypot(p[0]-center[0],p[1]-center[1])<Math.hypot(best[0]-center[0],best[1]-center[1])?p:best,ring[0]);
 return L.latLng(point[1],point[0]);
}
function ringArea(ring){let area=0;for(let i=0,j=ring.length-1;i<ring.length;j=i++)area+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];return area/2;}
function renderRegionCounts(){
 if(!data||!map||!adminData||!countLayer)return;
 countLayer.clearLayers();const z=map.getZoom(),level=z<3?'continent':z<5?'country':'admin',groups=new Map();
 const continents={Asia:[34,95],Europe:[53,16],Africa:[2,20],'North America':[43,-105],'South America':[-15,-59],Oceania:[-25,135],Antarctica:[-76,0]};
 if(level==='continent'){
  for(const [key,position] of Object.entries(continents)){
   const ids=[...new Set(active.filter(p=>!p.globalMap&&(p.geoUnits||[]).some(u=>u.continent===key)).map(p=>p.id))];
   if(ids.length)groups.set(key,{position:L.latLng(position),ids,name:key});
  }
 }else{
  const features=level==='country'?countries.toGeoJSON().features:adminData.features;
  for(const f of features){
   const key=level==='country'?f.properties.code:f.properties.id;
   const ids=[...new Set(active.filter(p=>!p.globalMap&&(p.geoUnits||[]).some(u=>level==='country'?u.country===key:u.admin===key)).map(p=>p.id))];
   if(!ids.length)continue;
   const bounds=L.geoJSON(f).getBounds();if(!map.getBounds().intersects(bounds))continue;
   const position=regionAnchor(f);if(!position)continue;
   const name=f.properties.name;
   groups.set(key,{position,ids,name});
  }
 }
 const levelName=level==='continent'?'Continent':level==='country'?'Country':'Province / state';
 el('region-count-heading').textContent=`Papers by ${levelName.toLowerCase()} · ${year??'all result years'}`;
 const sorted=[...groups].sort((a,b)=>b[1].ids.length-a[1].ids.length),summary=el('region-count-text');summary.replaceChildren();
 for(const [key,g] of sorted){
  const button=document.createElement('button');button.textContent=`${g.name} · ${g.ids.length} ${g.ids.length===1?'paper':'papers'}`;button.className='region-count-text-item';
  button.onclick=()=>selectCountRegion(g,levelName);summary.append(button);
 }
 if(!sorted.length)summary.textContent='No papers are explicitly indexed to this level in the current map view.';
 const globals=active.filter(p=>p.globalMap).length;
 el('region-count-note').textContent=`Unique papers per ${level==='continent'?'continent':'region in the current map view'}. Multi-region papers may appear in several regions. Global studies are counted separately: ${globals} papers. ${level==='admin'?'Papers without a known province/state are not assigned to one. Further zooming keeps this level.':'Zoom in for '+(level==='continent'?'country and ':'')+'province/state counts.'}`;
 const occupied=[];
 for(const [key,g] of sorted){
  if(!map.getBounds().pad(.15).contains(g.position))continue;
  const pixel=map.latLngToContainerPoint(g.position);if(occupied.some(p=>Math.abs(p.x-pixel.x)<64&&Math.abs(p.y-pixel.y)<49))continue;occupied.push(pixel);
  const label=`${g.name}: ${g.ids.length} papers`;
  const marker=L.marker(g.position,{keyboard:true,title:label,alt:label,zIndexOffset:900,icon:L.divIcon({className:'paper-count-marker',html:`<span class="paper-count-number">${g.ids.length}</span><span class="paper-count-name">${esc(g.name)}</span>`,iconSize:[80,48],iconAnchor:[40,24]})});
  marker.bindTooltip(`${esc(label)}<small>Click to view matching papers</small>`);marker.on('click',()=>selectCountRegion(g,levelName));marker.addTo(countLayer);
 }
 el('region-count-help').textContent=`Paper counts by ${levelName.toLowerCase()} · click a number to view papers · finest level: province/state`;
}
function selectCountRegion(g,levelName){setChosen({type:'feature',paperIds:g.ids,name:g.name,detail:`${g.name}: ${g.ids.length} papers · ${levelName.toLowerCase()} · ${year??'all result years'}. Global studies are counted separately.`});}
Promise.all(['data.json?v=live-total-20261203','countries.geojson','coverage.geojson?v=live-total-20261203','admin1.geojson?v=live-total-20261203'].map(u=>fetch(u).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}))).then(([d,w,g,a])=>{
 data=d;footprints=g;adminData=a;
 for(const f of adminData.features){let minx=180,miny=90,maxx=-180,maxy=-90;function walk(a){if(typeof a[0]==='number'){minx=Math.min(minx,a[0]);miny=Math.min(miny,a[1]);maxx=Math.max(maxx,a[0]);maxy=Math.max(maxy,a[1]);}else a.forEach(walk);}walk(f.geometry.coordinates);f._bounds=[minx,miny,maxx,maxy];}
 map=L.map('map',{minZoom:.5,maxZoom:19,zoomSnap:.5,zoomControl:false,preferCanvas:true}).setView([22,10],1.5);
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,noWrap:true,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
 L.control.zoom({position:'topright'}).addTo(map);L.control.scale({position:'bottomright',imperial:false}).addTo(map);
 map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a> · <a href="https://www.geoboundaries.org/">geoBoundaries</a> · IGN · MOLCA');
 countries=L.geoJSON(w,{onEachFeature:(f,l)=>{l.bindTooltip(esc(f.properties.name));l.on('click',e=>{const hits=activeFeatures.filter(x=>core.pointInGeometry([e.latlng.lng,e.latlng.lat],x.geometry)),ids=[...new Set([...hits.flatMap(x=>core.featurePapers(x,active,year).map(p=>p.id)),...active.filter(p=>p.globalMap).map(p=>p.id)])];setChosen({type:'feature',paperIds:ids,name:f.properties.name,detail:ids.length?'Papers with a plotted study area at this location, including global mapping studies.':'No plotted study boundary at this location. Unlocated benchmark studies remain under Clear area.'});});}}).addTo(map);
 adminLayer=L.geoJSON([],{style:{color:'#7a8f88',weight:.6,fillOpacity:0,interactive:false}}).addTo(map);
 coverage=L.featureGroup().addTo(map);countLayer=L.layerGroup().addTo(map);setupTimeline();setYear(year);worldView();
 map.on('moveend zoomend',()=>{clearTimeout(statsTimer);statsTimer=setTimeout(renderRegionCounts,120);});
}).catch(error=>{console.error(error);el('count').textContent='Could not load the collection. Please refresh.';el('year-context').textContent='Map data unavailable';});

