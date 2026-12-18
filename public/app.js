'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const map=L.map('map',{zoomSnap:.25,zoomDelta:1,attributionControl:true,maxZoom:18,minZoom:9})
const base=L.point(4048*256,2746*256+75)
const project=(x,y)=>map.unproject(base.add([x,y]),13)
const bounds=L.latLngBounds(project(0,0),project(2168,1973))
map.setMaxBounds(bounds.pad(.25))
map.attributionControl.setPrefix(false)
L.imageOverlay('coast.webp',bounds,{attribution:'© Esri, HERE, Garmin, OSM · Postcodes.io'}).addTo(map)
const streets=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{minZoom:14,maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map)
const layer=L.layerGroup().addTo(map),info=$('#info')
let places=[],visible=[],saved=new Set(),fav=false,category=''
try{saved=new Set(JSON.parse(localStorage.getItem('days')||'[]'))}catch{}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const txt=s=>s==='?'?'Уточните у организатора':esc(s)
const coord=p=>[p.lat,p.lng]
const flag=p=>p.status?'<b class="flag">'+esc(p.status)+'</b>':''
const initials={3:'AW',13:'PJ',15:'SB',19:'N',25:'AS',27:'BS',28:'TB',31:'IP',40:'LL',42:'HA',43:'LS',44:'T',45:'FS',51:'T',54:'DD',56:'LL',57:'AS'}
function badge(p){
 const fallback=initials[p.id]||p.name[0].toUpperCase()
 const logo=p.logo?'<img alt="" src="'+esc(p.logo)+'" draggable="false">':''
 return '<span aria-hidden="true" class="badge '+p.type+'"><span class="brand">'+esc(fallback)+logo+'</span><span class="ref">'+p.id+'</span></span>'
}
document.addEventListener('error',e=>{
 if(e.target.matches?.('.brand img'))e.target.remove()
},true)
function fit(){
 if(!visible.length)return
 map.invalidateSize()
 map.fitBounds(visible.map(coord),{padding:map.getSize().x<550?[25,31]:[56,75],maxZoom:visible.length===1?15:13,animate:false})
}
function draw(){
 layer.clearLayers()
 if(!visible.length)return
 const sz=map.getSize(), gap=sz.x<550?45:48, used=[]
 const labels=sz.x<550?[[655,1870,'Poole'],[1500,1920,'Bournemouth'],[1530,405,'Ringwood']]:[[643,1872,'Poole'],[1360,1860,'Bournemouth'],[1680,293,'Ringwood'],[1110,825,'Ferndown']]
 if(map.getZoom()<13.4)for(const [x,y,name] of labels){
  L.marker(project(x,y),{interactive:false,keyboard:false,zIndexOffset:-900,icon:L.divIcon({className:'',iconSize:[0,0],html:'<div class="citytag">'+name+'</div>'})}).addTo(layer)
 }
 const groups=[]
 for(const p of visible){
  const point=map.latLngToContainerPoint(coord(p))
  const group=sz.x<550 && map.getZoom()<14 && groups.find(g=>g.point.distanceTo(point)<50)
  if(group)group.items.push(p)
  else groups.push({point,items:[p]})
 }
 for(const g of groups)if(g.items.length>1)used.push(g.point)
 for(const {items} of groups){
  const p=items[0]
  if(items.length>1){
   const count=items.length
   const cluster=L.marker(coord(p),{title:count+' мест',icon:L.divIcon({className:'bundle',html:'<span class="pin">'+count+'</span>',iconSize:[36,36]})}).addTo(layer)
   cluster.on('click',()=>{map.fitBounds(items.map(coord),{padding:[36,36],maxZoom:15,animate:false});draw()})
   continue
  }
  const origin=map.latLngToContainerPoint(coord(p))
  if(origin.x< -15||origin.y< -15||origin.x>sz.x+15||origin.y>sz.y+15)continue
  let pos=origin
  const valid=q=>q.x>gap/2&&q.x<sz.x-gap/2-5&&q.y>gap/2+6&&q.y<sz.y-gap/2&&used.every(o=>o.distanceTo(q)>=gap)
  if(!valid(pos))for(let n=1;n<720;n++){
   let r=gap*Math.sqrt(n/10),a=n*2.39996
   const q=origin.add([Math.cos(a)*r,Math.sin(a)*r])
   if(valid(q)){pos=q;break}
  }
  used.push(pos)
  const to=map.containerPointToLatLng(pos)
  if(pos!==origin)L.polyline([coord(p),to],{color:'#40545a',weight:1.3,opacity:.67,interactive:false}).addTo(layer)
  const marker=L.marker(to,{title:p.name,icon:L.divIcon({className:'dot',html:badge(p),iconSize:[gap-8,gap-8]})}).addTo(layer)
  marker.getElement().setAttribute('aria-label',p.id+' '+p.name)
  marker.on('click',()=>openPlace(p))
 }
}
map.on('moveend resize',draw)
function save(p){
 if(saved.has(p.id))saved.delete(p.id);else saved.add(p.id)
 try{localStorage.setItem('days',JSON.stringify([...saved]))}catch{}
 render(false)
}
function render(refit=true){
 const q=$('#query').value.trim().toLowerCase(),city=$('#city').value,day=$('#day').value
 visible=places.filter(p=>(!fav||saved.has(p.id))&&(!category||p.type===category)&&(!city||p.city===city)&&(!day||p.sessions.some(s=>s.day===day))&&
 (/^#?\d+$/.test(q)?p.id===Number(q.replace('#','')):[p.name,p.address,p.city,p.church,...p.sessions.map(s=>s.title)].join(' ').toLowerCase().includes(q)))
 $('#count').textContent='Найдено: '+visible.length+' из '+places.length
 $('#nf').textContent=saved.size||''
 $('#fav').classList.toggle('on',fav);$('#browse').classList.toggle('on',!fav)
 all('[data-cat]').forEach(b=>b.classList.toggle('on',b.dataset.cat===category))
 $('#list').innerHTML=visible.map(p=>'<div class="row"><button aria-label="№ '+p.id+' '+esc(p.name)+'" data-open="'+p.id+'">'+badge(p)+'<div><b>'+esc(p.name)+'</b><small>'+esc(p.church||p.address)+'</small>'+flag(p)+'<div class="when">'+esc(p.sessions.map(s=>s.day+' '+s.time).join(' · '))+'</div></div></button><button data-save="'+p.id+'" aria-label="Избранное '+p.id+'" aria-pressed="'+saved.has(p.id)+'" class="heart '+(saved.has(p.id)?'saved':'')+'">'+(saved.has(p.id)?'♥':'♡')+'</button></div>').join('')||'<p class="empty">Нет подходящих мест. Измените фильтры или добавьте места в избранное.</p>'
 if(refit){fit();$('#list').scrollTop=0}
 draw()
}
function popup(content){
 $('article').innerHTML=content
 if(!info.open)info.showModal()
 info.scrollTop=0
}
function openPlace(p){
 const route='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((p.church||'')+' '+p.address+', UK')
 const sessions=p.sessions.map(s=>'<div class="session"><b>'+esc([s.title,s.day,s.time].filter(Boolean).join(' · '))+'</b><br>'+txt(s.age)+' · '+txt(s.price)+'<br>Запись — '+txt(s.booking)+'<br>'+(s.term==='Да'?'Только в учебные недели':s.term==='Нет'?'Включая каникулы':'Каникулы — уточните')+'</div>').join('')
 const detail=p.type==='play'?'<h3>Возраст и стоимость</h3>'+esc(p.price)+'<h3>Семейные условия</h3>'+esc(p.family)+'<h3>Как попасть</h3>'+esc(p.booking):sessions+'<p>'+esc(p.note)+'</p>'+(p.contact?.match(/^0[\d ]+$/)?'<a href="tel:'+p.contact.replaceAll(' ','')+'">'+p.contact+'</a>':'')
 const src=p.sources.map((s,i)=>'<a target="_blank" rel="noopener" href="'+esc(s)+'">'+(i+1)+'. '+esc(new URL(s).hostname.replace(/^www\./,''))+'</a>').join('<br>')
 popup(badge(p)+'<h2 id="title">'+esc(p.name)+'</h2>'+flag(p)+(p.church?'<b>'+esc(p.church)+'</b>':'')+'<p>'+esc(p.address)+'</p><a target="_blank" rel="noopener" class="route" href="'+route+'">Маршрут в Google Maps ↗</a>'+detail+'<div class="actions"><button id="heart"></button><button id="show">На карте</button></div><h3>Источники</h3>'+src+'<small>Данные от '+esc(p.checked.split('-').reverse().join('.'))+'. Перед выездом уточните условия и наличие мест.</small>')
 const label=()=>$('#heart').textContent=saved.has(p.id)?'♥ Убрать из избранного':'♡ В избранное'
 label();$('#heart').onclick=()=>{save(p);label()}
 $('#show').onclick=()=>{info.close();if(!visible.includes(p))reset();listing(false);map.invalidateSize();map.setView(coord(p),15,{animate:false});draw()}
 history.replaceState(null,'','#'+p.id)
}
const find=id=>places.find(p=>p.id===Number(id))
$('#list').onclick=e=>{
 const b=e.target.closest('button')
 if(b?.dataset.open)openPlace(find(b.dataset.open))
 if(b?.dataset.save)save(find(b.dataset.save))
}
function listing(active){document.body.classList.toggle('listing',active);$('#toggle').textContent=active?'Карта':'Список';if(!active)fit()}
$('#toggle').onclick=()=>listing(!document.body.classList.contains('listing'))
$('#fit').onclick=fit
function reset(){fav=false;category='';$('#city').value=$('#day').value=$('#query').value='';render()}
$('#browse').onclick=$('#reset').onclick=reset
$('#fav').onclick=()=>{reset();fav=true;render();if(innerWidth<=740)listing(true)}
all('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;if(category!=='group')$('#day').value='';render()})
$('#city').onchange=$('#query').oninput=()=>render()
$('#day').onchange=()=>{if($('#day').value)category='group';render()}
$('.close').onclick=()=>info.close()
info.onclick=e=>{if(e.target===info)info.close()}
info.onclose=()=>history.replaceState(null,'',location.pathname)
$('#about').onclick=()=>popup('<h2 id="title">О карте</h2><p>Оранжевая рамка — игровые кафе и центры, бирюзовая — церковные группы. В центре — логотип места, организатора или инициалы. Маленький номер справа сверху совпадает со справочником. Нажмите на значок для цен, расписания и маршрута.</p><p>Тёмные кружки показывают количество мест. Нажмите, чтобы приблизить. Линии ведут к центрам почтовых индексов. Точный вход ищите по адресу. Фильтр по дню показывает обычное расписание групп, включая группы на паузе. В каникулы возможны отмены.</p><p>Избранное хранится на этом устройстве. Дата сверки и источники указаны в каждой карточке. Неуказанная цена не означает бесплатный вход.</p><small>Postcodes.io • © Esri, HERE, Garmin, INCREMENT P, USGS, METI/NASA, NGA, OpenStreetMap contributors, GIS User Community.</small>')
new ResizeObserver(()=>{if($('#map').offsetWidth)map.invalidateSize()}).observe($('#canvas'))
map.fitBounds(bounds)
fetch('places.json').then(r=>r.json()).then(data=>{
 places=data;render()
 const p=find(location.hash.slice(1));if(p)openPlace(p)
}).catch(e=>{$('#count').textContent='Ошибка загрузки. Обновите страницу.';console.error(e)})
