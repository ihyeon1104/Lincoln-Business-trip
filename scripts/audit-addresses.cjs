// Public address audit; no API keys, no private data, no live-site edits.
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const raw=JSON.parse(html.match(/const raw=(\[[\s\S]*?\]);/)[1]);
const geo=JSON.parse(html.match(/const geo=(\{[^\n]*\});/)[1]);
const endpoint='https://gis.lincoln.ne.gov/public/rest/services/BuildingSafety/Addresses/MapServer/1/query';
const norm=x=>String(x??'').trim().toUpperCase();
const strip=s=>s.replace(/\s+(?:#\s*|STE\s+|SUITE\s+|APT\s+)[A-Z0-9-]+$/i,'');
const canon=s=>norm(strip(s)).replace(/\b(STREET|ROAD|PARKWAY|AVENUE|DRIVE|BOULEVARD|LANE|COURT|NORTH|SOUTH|EAST|WEST)\b/g,w=>({STREET:'ST',ROAD:'RD',PARKWAY:'PKWY',AVENUE:'AVE',DRIVE:'DR',BOULEVARD:'BLVD',LANE:'LN',COURT:'CT',NORTH:'N',SOUTH:'S',EAST:'E',WEST:'W'})[w]).replace(/[.,]/g,'').replace(/\s+/g,' ');
const valid=(p,city)=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&(city==='Lincoln'?p[0]>40.65&&p[0]<41&&p[1]>-97&&p[1]<-96.4:p[0]>41.1&&p[0]<41.5&&p[1]>-96.4&&p[1]<-95.7);
const distance=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180));
async function json(base,params){const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);const r=await fetch(u,{signal:AbortSignal.timeout(20000),headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status);const d=await r.json();if(d.error)throw Error(JSON.stringify(d.error));return d;}
async function gis(street,city){
 if(city!=='Lincoln')return {status:'not_applicable'};
 const m=canon(street).match(/^(\d+)\s+(?:(N|S|E|W)\s+)?(.+?)\s+(ST|RD|PKWY|AVE|DR|BLVD|CT|LN|WAY)$/);
 if(!m)return {status:'unparsed'};
 const unit=norm(street.match(/(?:#\s*|STE\s+|SUITE\s+|APT\s+)([A-Z0-9-]+)$/i)?.[1]);
 const d=await json(endpoint,{where:"HOUSENO='"+m[1]+"' AND STNAME='"+m[3].replace(/'/g,"''")+"'",outFields:'HOUSENO,STPRE,STNAME,STTYPE,STSUF,UNITNO,CITY,STATE,ZIP,AddressType,FullAddress',returnGeometry:'true',outSR:'4326',f:'json'});
 if(d.exceededTransferLimit)return {status:'truncated'};
 const all=(d.features||[]).filter(f=>{const a=f.attributes||{};return norm(a.HOUSENO)===m[1]&&norm(a.STPRE)===(m[2]||'')&&norm(a.STNAME)===m[3]&&norm(a.STTYPE)===m[4]&&!norm(a.STSUF)&&norm(a.CITY)==='LINCOLN'&&norm(a.STATE)==='NE'&&['LEGAL','ALSO KNOWN AS'].includes(norm(a.AddressType))&&valid([f.geometry?.y,f.geometry?.x],city)});
 const unitOf=f=>norm(f.attributes.UNITNO).replace(/^(#|STE\s+|SUITE\s+|APT\s+)/,'');
 const units=unit?all.filter(f=>unitOf(f)===unit):[];
 const base=all.filter(f=>!unitOf(f));
 const candidates=units.length?units:base.length?base:all;
 if(!candidates.length)return {status:'no_exact_match'};
 const p=[candidates[0].geometry.y,candidates[0].geometry.x];
 if(candidates.some(f=>distance(p,[f.geometry.y,f.geometry.x])>35))return {status:'ambiguous',count:candidates.length};
 return {status:'matched',point:p,address:candidates[0].attributes.FullAddress,precision:unit?(units.length?'unit':'building'):'building'};
}
async function census(street,city){
 const d=await json('https://geocoding.geo.census.gov/geocoder/locations/address',{street:strip(street),city,state:'NE',benchmark:'Public_AR_Current',format:'json'});
 const matches=(d.result?.addressMatches||[]).filter(x=>{const a=x.addressComponents||{};const p=[x.coordinates?.y,x.coordinates?.x];return norm(a.city)===norm(city)&&norm(a.state)==='NE'&&canon(x.matchedAddress.split(',')[0])===canon(street)&&valid(p,city)});
 if(!matches.length)return {status:'no_exact_match'};
 const p=[matches[0].coordinates.y,matches[0].coordinates.x];
 if(matches.some(x=>distance(p,[x.coordinates.y,x.coordinates.x])>35))return {status:'ambiguous'};
 return {status:'matched',point:p,address:matches[0].matchedAddress,precision:'street_range'};
}
async function safe(fn){try{return await fn()}catch(e){return {status:'error',error:String(e.message).slice(0,200)}}}
async function audit(row){
 const [id,cat,name,street,area,desc,source,reco,provisional,cityFull='Lincoln, NE, USA']=row;
 const city=cityFull.split(',')[0],existing=geo[id]||null;
 const item={id,name,street,city,existing};
 if(provisional)return {...item,status:'business_unconfirmed'};
 const [g,c]=await Promise.all([safe(()=>gis(street,city)),safe(()=>census(street,city))]);
 const gap=g.point&&c.point?Math.round(distance(g.point,c.point)):null;
 const best=g.point||c.point||null;
 const drift=existing&&best?Math.round(distance(existing,best)):null;
 let status=existing?(drift===null?'existing_unverified':drift>100?'existing_check':'existing_address_consistent'):'unresolved';
 if(!existing&&g.point)status=gap!==null&&gap>120?'source_conflict':'building_candidate';
 else if(!existing&&c.point)status='street_range_candidate';
 if(!existing&&['airport','bryan','chi'].includes(id)&&best)status='entrance_review';
 return {...item,gis:g,census:c,gap_m:gap,existing_distance_m:drift,status};
}
(async()=>{const out=[];let i=0;async function worker(){while(i<raw.length){const row=raw[i++];const result=await audit(row);out.push(result);console.log('AUDIT '+JSON.stringify(result));}}await Promise.all([worker(),worker(),worker()]);out.sort((a,b)=>raw.findIndex(r=>r[0]===a.id)-raw.findIndex(r=>r[0]===b.id));fs.writeFileSync('address-audit.json',JSON.stringify(out,null,2)+'\n');console.log('SUMMARY '+JSON.stringify(out.reduce((a,x)=>(a[x.status]=(a[x.status]||0)+1,a),{})));})().catch(e=>{console.error(e);process.exitCode=1});
