const origin='https://ihyeon1104.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'apikey, content-type','Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fields='id,owner_hash,name,street,category,description,latitude,longitude,tags,created_at';
const categories=['asian','local','chain','bar','cafe'],tagIds=['solo','group','takeout','delivery','budget','late','local'];
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST'||req.headers.get('origin')!==origin)return reply({error:'Forbidden'},403);
 const keys=JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}');
 const api=req.headers.get('apikey');
 if(!api||(!Object.values(keys).includes(api)&&api!==Deno.env.get('SUPABASE_ANON_KEY')))return reply({error:'Unauthorized'},401);
 try{
 const body=await req.text();if(body.length>5000)return reply({error:'Request too large'},413);
 const x=JSON.parse(body);if(!/^[a-f0-9]{64}$/.test(x.token||''))return reply({error:'Invalid device key'},400);
 const owner=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x.token)))).map(b=>b.toString(16).padStart(2,'0')).join('');
 const root=Deno.env.get('SUPABASE_URL')+'/rest/v1/guest_restaurants';
 const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
 if(!service)return reply({error:'Server configuration unavailable'},503);
 const h={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:'return=representation'};
 const out=(r)=>{const {owner_hash,...rest}=r;return {...rest,owned:owner_hash===owner};};
 async function db(method,params,data){const r=await fetch(root+'?'+new URLSearchParams(params),{method,headers:h,...(data?{body:JSON.stringify(data)}:{})});if(!r.ok){const e=await r.json().catch(()=>({}));throw {status:r.status,code:e.code};}return await r.json();}
 if(x.action==='list'){const rows=await db('GET',{select:fields,order:'created_at.desc',limit:'500'});return reply({rows:rows.map(out)});}
 if(!['create','update','delete'].includes(x.action))return reply({error:'Invalid action'},400);
 if(x.action!=='create'&&!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x.id||''))return reply({error:'Invalid id'},400);
 const filter={select:fields,id:'eq.'+x.id,owner_hash:'eq.'+owner};
 if(x.action==='delete'){const rows=await db('DELETE',filter);return rows.length?reply({ok:true}):reply({error:'Not found or not yours'},404);}
 const g=x.place||{},name=typeof g.name==='string'?g.name.trim():'',street=typeof g.street==='string'?g.street.trim():'',desc=typeof g.desc==='string'?g.desc.trim():'';
 if(!name||name.length>100||!street||street.length>160||desc.length>400||!categories.includes(g.cat))return reply({error:'Invalid restaurant'},400);
 const geo=g.geo;if(geo!==null&&(!Array.isArray(geo)||geo.length!==2||!geo.every(Number.isFinite)||geo[0]<40.65||geo[0]>41.02||geo[1]<-96.95||geo[1]>-96.45))return reply({error:'Invalid coordinates'},400);
 const tags=Array.isArray(g.tags)?[...new Set(g.tags.filter(t=>tagIds.includes(t)))]:[];
 const data={name,street,category:g.cat,description:desc,latitude:geo?.[0]??null,longitude:geo?.[1]??null,tags};
 const rows=x.action==='create'?await db('POST',{select:fields},{...data,owner_hash:owner}):await db('PATCH',filter,data);
 return rows.length?reply({row:out(rows[0])}):reply({error:'Not found or not yours'},404);
 }catch(e){if(e.code==='23505')return reply({error:'Already registered'},409);if(e.code==='P0001')return reply({error:'Registration limit reached; try later'},429);return reply({error:'Database request failed'},500);}
});