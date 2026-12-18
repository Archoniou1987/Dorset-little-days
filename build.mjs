import {existsSync,cpSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const places=JSON.parse(process.env.PUBLIC_PLACES_JSON||readFileSync('public/places.json','utf8'))
const logos=JSON.parse(readFileSync('logo-sources.json','utf8'))
places.sort((a,b)=>a.id-b.id)
assert.equal(places.length,58)
for(const [i,p] of places.entries()){
 assert.equal(p.id,i+1)
 // Keep local branding when a weekly data snapshot replaces places.json.
 delete p.logo
 if(logos[p.id]){
  const asset=p.id===38 ? 35 : p.id
  p.logo='logos/'+asset+'.webp'
  assert(existsSync('public/'+p.logo),'Missing logo for '+p.name)
 }
 assert(p.lat>50.65&&p.lat<50.91&&p.lng>-2.15&&p.lng< -1.68)
 assert(p.name && p.address && p.checked && p.sources.length && p.sources.every(s=>new URL(s).protocol==='https:'))
 assert(i<24?p.price && p.type==='play':p.type==='group' && p.sessions.length && p.sessions.every(s=>s.day&&s.time&&s.price))
}
cpSync('public','dist',{recursive:true})
for (const f of ['leaflet.css','leaflet.js','images']) cpSync('node_modules/leaflet/dist/'+f,'dist/'+f,{recursive:true})
cpSync('node_modules/leaflet/LICENSE','dist/leaflet-license.txt')
writeFileSync('dist/places.json',JSON.stringify(places))
