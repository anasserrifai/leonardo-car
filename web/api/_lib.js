import { put, get } from '@vercel/blob';
export const SB='https://upabomfzqbajgwvfhpyz.supabase.co';
export const ANON='sb_publishable_jQa1Wg_EQF9Xiv_Uv5LpKg_zgjHxJdS';
const PATH='leonardo/db.json';
export const FLEET=[{"id": "mercedes-c", "name": "Mercedes Classe C", "price": 900, "available": true, "stock": 1}, {"id": "vw-golf", "name": "Volkswagen Golf 8", "price": 600, "available": true, "stock": 2}, {"id": "peugeot-2008", "name": "Peugeot 2008", "price": 400, "available": true, "stock": 1}, {"id": "dacia-duster", "name": "Dacia Duster", "price": 400, "available": true, "stock": 1}, {"id": "hyundai-i20", "name": "Hyundai i20", "price": 300, "available": true, "stock": 2}, {"id": "peugeot-208", "name": "Peugeot 208", "price": 350, "available": true, "stock": 3}, {"id": "audi-q7", "name": "Audi Q7", "price": 1000, "available": true, "stock": 1}, {"id": "renault-clio", "name": "Renault Clio 4", "price": 200, "available": true, "stock": 3}, {"id": "seat-leon", "name": "Seat Leon FR", "price": 500, "available": true, "stock": 1}, {"id": "hyundai-accent", "name": "Hyundai Accent", "price": 300, "available": true, "stock": 1}, {"id": "vw-touareg", "name": "Volkswagen Touareg", "price": 1000, "available": true, "stock": 1}, {"id": "cupra-formentor", "name": "Cupra Formentor", "price": 700, "available": true, "stock": 1}, {"id": "renault-megane", "name": "Renault Megane", "price": 400, "available": true, "stock": 1},{"id":"hyundai-tucson","name":"Hyundai Tucson","price":700,"available":true,"stock":1},{"id":"alfa-stelvio","name":"Alfa Romeo Stelvio","price":900,"available":true,"stock":1},{"id":"mercedes-cla","name":"Mercedes CLA AMG","price":1200,"available":true,"stock":1},{"id":"vw-troc","name":"Volkswagen T-Roc","price":600,"available":true,"stock":1},{"id":"porsche-macan","name":"Porsche Macan","price":1500,"available":true,"stock":1},{"id":"dacia-sandero","name":"Dacia Sandero","price":250,"available":true,"stock":1},{"id":"renault-clio5","name":"Renault Clio 5","price":300,"available":true,"stock":1}];
export const seed=()=>({cars:structuredClone(FLEET),reservations:[]});
export const SN_CODE={'mercedes-c':'MER-C','vw-golf':'VW-G8','peugeot-2008':'PEU-2008','dacia-duster':'DAC-DUS','hyundai-i20':'HYU-I20','peugeot-208':'PEU-208','audi-q7':'AUD-Q7','renault-clio':'REN-CL4','seat-leon':'SEA-LEO','hyundai-accent':'HYU-ACC','vw-touareg':'VW-TOU','cupra-formentor':'CUP-FOR','renault-megane':'REN-MEG','hyundai-tucson':'HYU-TUC','alfa-stelvio':'ALF-STE','mercedes-cla':'MER-CLA','vw-troc':'VW-TROC','porsche-macan':'POR-MAC','dacia-sandero':'DAC-SAN','renault-clio5':'REN-CL5'};
export const snOf=(id,u)=>'LC-'+(SN_CODE[id]||String(id).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8))+'-'+String(u).padStart(2,'0');
export const stockOf=c=>{const n=parseInt(c&&c.stock,10);return Number.isFinite(n)?Math.min(999,Math.max(0,n)):1;};
export const todayISO=()=>new Date().toISOString().slice(0,10);
// Stock dérivé des réservations: pending+confirmed consomment 1 unité sur [debut,fin).
// Retour Admin (done) ou refus (cancelled) libère l'unité = restock automatique, sans double comptage.
export function enrichCars(db){
 const today=todayISO();
 return db.cars.map(c=>{
  const stock=stockOf(c);
  const active=db.reservations.filter(r=>r.carId===c.id&&['pending','confirmed'].includes(r.status)&&today<r.fin);
  const reserved=active.length, remaining=Math.max(0,stock-reserved);
  const nextReturn=remaining<=0&&active.length?active.map(r=>r.fin).sort()[0]:null;
  // Per-unit availability: reservation with unit=N blocks only unit N;
  // legacy reservations without unit block units from the end.
  const taken=new Set(active.map(r=>parseInt(r.unit,10)).filter(u=>u>=1&&u<=stock));
  let legacy=active.filter(r=>!(parseInt(r.unit,10)>=1)).length;
  for(let u=stock;u>=1&&legacy>0;u--){if(!taken.has(u)){taken.add(u);legacy--;}}
  const units=Array.from({length:stock},(_,i)=>({unit:i+1,sn:snOf(c.id,i+1),available:Boolean(c.available)&&!taken.has(i+1)}));
  return {...c,stock,reserved,remaining,nextReturn,units,availableNow:Boolean(c.available)&&remaining>0};
 });
}
export const overlapCount=(db,carId,debut,fin)=>db.reservations.filter(r=>r.carId===carId&&['pending','confirmed'].includes(r.status)&&overlap(debut,fin,r.debut,r.fin)).length;
// Supabase (nouveau projet LEONARDO) si env présentes, sinon fallback Blob.
// Migration auto: au 1er load Supabase vide, on copie voitures+réservations du Blob (préservées).
const SUPA_URL=(process.env.SUPABASE_URL||'https://kzxqbrbnvzutpzovorha.supabase.co').replace(/\/$/,'');
const SUPA_KEY=(process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim().replace(/^['"]|['"]$/g,'');
// Auth client calls (signup/signin/verify) should use the publishable key when
// configured; secret key stays server-DB only. Fallback keeps current live flow.
const SUPA_PUBLISHABLE=(process.env.SUPABASE_PUBLISHABLE_KEY||'').trim().replace(/^['"]|['"]$/g,'');
export const AUTH_URL=SUPA_URL; export const AUTH_KEY=()=>SUPA_PUBLISHABLE||SUPA_KEY;
export const supabaseReady=()=>Boolean(SUPA_URL&&SUPA_KEY);
async function supa(path,opts={}){
 // Legacy service_role = JWT (apikey + Bearer). New sb_secret keys: apikey only,
 // sending them as Bearer makes PostgREST reject with 401 Invalid API key.
 const auth=SUPA_KEY.startsWith('sb_')?{}:{Authorization:'Bearer '+SUPA_KEY};
 const r=await fetch(SUPA_URL+'/rest/v1/'+path,{...opts,headers:{apikey:SUPA_KEY,...auth,'Content-Type':'application/json',Prefer:'return=representation,resolution=merge-duplicates',...(opts.headers||{})}});
 if(!r.ok)throw new Error('supabase '+r.status+' '+(await r.text()).slice(0,200));
 const t=await r.text();return t?JSON.parse(t):null;
}
const carOut=c=>({id:c.id,name:c.name,price:c.price==null?null:Number(c.price),available:Boolean(c.available),stock:stockOf(c)});
const resOut=r=>({id:r.id,nom:r.nom,tel:r.tel,carId:r.car_id,voiture:r.voiture,lieu:r.lieu,debut:r.debut,fin:r.fin,status:r.status,createdAt:r.created_at,updatedAt:r.updated_at,userEmail:r.user_email||null,userId:r.user_id||null,heureDebut:r.heure_debut||'',heureFin:r.heure_fin||'',vol:r.vol||'',email:r.email||'',entreprise:r.entreprise||'',message:r.message||''});
async function loadBlob(){
 try{const r=await get(PATH,{access:'private'}); if(!r||!r.stream) return seed();
  const t=await new Response(r.stream).text(); const d=JSON.parse(t);
  if(!d.cars||!d.reservations) return seed(); d.cars=d.cars.filter(c=>FLEET.some(f=>f.id===c.id)); for(const f of FLEET){const c=d.cars.find(x=>x.id===f.id); if(!c)d.cars.push({...f}); else{if(c.price==null)c.price=f.price;if(c.stock==null)c.stock=1;}} return d;
 }catch(e){ if(String(e.message||e).toLowerCase().includes('not found')) return seed(); throw e; }
}
export async function load(){
 if(!supabaseReady())return loadBlob();
 try{
  let [cars,res,blob]=await Promise.all([supa('leonardo_cars?select=*'),supa('leonardo_reservations?select=*&order=created_at.asc'),loadBlob().catch(()=>null)]);
  if(!cars.length){const db=blob||await loadBlob();await save(db);console.info('Supabase migration Blob->Supabase done:',db.cars.length,'cars',db.reservations.length,'reservations');return db;}
  console.info('Supabase load ok:',cars.length,'cars',res.length,'reservations');
  cars=cars.filter(c=>FLEET.some(f=>f.id===c.id));for(const f of FLEET)if(!cars.find(c=>c.id===f.id))cars.push({...f});
  // Stock: colonne Supabase si présente, sinon valeur Blob (dual-write dans save) — persistant dans les 2 cas.
  const blobStock={}; if(blob)for(const c of blob.cars||[])if(c.stock!=null)blobStock[c.id]=c.stock;
  const blobRes={}; if(blob)for(const r of blob.reservations||[])blobRes[r.id]=r;
  return {cars:FLEET.map(f=>carOut({...f})),
   reservations:res.map(r=>{const o=resOut(r),b=blobRes[r.id]||{};for(const k of ['heureDebut','heureFin','vol','email','entreprise','message','unit'])if(!o[k]&&b[k])o[k]=b[k];return o;})};
 }catch(e){ // Bad/rotated key must never blank the fleet: serve Blob until key is fixed.
  console.error('Supabase load failed, fallback Blob:',e.message);return loadBlob();
 }
}
async function saveBlob(db){
 await put(PATH,JSON.stringify(db),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json',cacheControlMaxAge:0});
}
export async function save(db){
 for(const c of db.cars)c.stock=stockOf(c);
 if(!supabaseReady())return saveBlob(db);
 try{await saveSupa(db);}
 catch(e){console.error('Supabase save failed, fallback Blob:',e.message);return saveBlob(db);}
 try{await saveBlob(db);}catch(e){console.error('Blob dual-write failed:',e.message);}
}
async function saveSupa(db){
 const carRows=db.cars.map(c=>({id:c.id,name:c.name,price:c.price,available:c.available,stock:stockOf(c),updated_at:new Date().toISOString()}));
 try{await supa('leonardo_cars?on_conflict=id',{method:'POST',body:JSON.stringify(carRows)});}
 catch(e){if(!/stock|column/.test(String(e.message)))throw e;
  await supa('leonardo_cars?on_conflict=id',{method:'POST',body:JSON.stringify(carRows.map(({stock,...x})=>x))});}
 if(db.reservations.length){const rows=db.reservations.map(r=>({id:r.id,nom:r.nom,tel:r.tel,car_id:r.carId,voiture:r.voiture,lieu:r.lieu,debut:r.debut,fin:r.fin,status:r.status,created_at:r.createdAt||new Date().toISOString(),updated_at:r.updatedAt||r.createdAt||new Date().toISOString(),user_email:r.userEmail||null,user_id:r.userId||null,email:r.email||null}));
  try{await supa('leonardo_reservations?on_conflict=id',{method:'POST',body:JSON.stringify(rows)});}
  catch(e){if(!/user_email|user_id|email|column/.test(String(e.message)))throw e;
   await supa('leonardo_reservations?on_conflict=id',{method:'POST',body:JSON.stringify(rows.map(({user_email,user_id,email,...x})=>x))});}}
}
export async function getAdmin(req){
 const h=req.headers.authorization||'';
 if(!h.startsWith('Bearer '))return null;
 const r=await fetch(SB+'/auth/v1/user',{headers:{apikey:ANON,Authorization:h}});
 if(!r.ok)return null;
 const u=await r.json();
 return u.email==='anasserrifai77@gmail.com'?u:null;
}
export async function requireAdmin(req,res){
 const u=await getAdmin(req);
 if(!u){res.status(401).json({error:'login_required'});return null;}
 return u;
}
// Mandatory client gate: verified user account (or admin) required, no guest view.
export async function requireClient(req,res){
 const u=await getUser(req)||await getAdmin(req);
 if(!u){res.status(401).json({error:'login_required',message:'Connectez-vous ou créez un compte pour continuer.'});return null;}
 return u;
}
export const overlap=(a,b,c,d)=>a<d&&c<b;
export function cors(req,res){
 const o=req.headers.origin||'';
 if(/^https:\/\/leonardo-admin[a-z0-9-]*\.vercel\.app$/.test(o)||o==='https://leonardo-car-justme-aee1.vercel.app'){
  res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
 }
 if(req.method==='OPTIONS'){res.status(204).end();return true;}
 return false;
}

export async function authCall(path,body,token){
 const r=await fetch(AUTH_URL+'/auth/v1/'+path,{method:'POST',headers:{apikey:AUTH_KEY(),'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body||{})});
 const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(e){}
 return {ok:r.ok,status:r.status,data:d};
}
export const isVerified=u=>Boolean(u&&(u.email_confirmed_at||u.confirmed_at));
// Profile (nom complet / téléphone / adresse) stored in Supabase Auth DB
// (auth.users user_metadata) — persistent, per-user, no extra table/SQL needed.
export const profileOf=u=>{const m=(u&&u.user_metadata)||{};
 const phone=String(m.phone||'').trim();return {name:String(m.name||''),nameSet:Boolean(String(m.name||'').trim()),phone,phoneLocked:Boolean(phone),address:String(m.address||''),email:u?u.email:''};};

export const normEmail=v=>String(v||'').trim().toLowerCase();
export const normPhone=v=>{let d=String(v||'').replace(/\D/g,'');if(d.startsWith('00212'))d=d.slice(5);else if(d.startsWith('212')&&d.length>9)d=d.slice(3);if(d.startsWith('0'))d=d.slice(1);return d.length>=9?d.slice(-9):'';};
// Guest reservation -> account: match by user id, account email, reservation email, or phone.
export function reservationMatchesUser(r,u){
 if(!r||!u)return false;
 const ue=normEmail(u.email),up=normPhone(profileOf(u).phone);
 if(r.userId&&u.id&&r.userId===u.id)return true;
 if(ue&&(normEmail(r.userEmail)===ue||normEmail(r.email)===ue))return true;
 if(up&&normPhone(r.tel)===up)return true;
 return false;
}
export async function updateProfile(req,u,profile){
 const h=req.headers.authorization||'';
 const data={...((u&&u.user_metadata)||{}),name:profile.name,phone:profile.phone,address:profile.address};
 const r=await fetch(AUTH_URL+'/auth/v1/user',{method:'PUT',
  headers:{apikey:AUTH_KEY(),Authorization:h,'Content-Type':'application/json'},
  body:JSON.stringify({data})});
 const t=await r.text();let d={};try{d=t?JSON.parse(t):{}}catch(e){}
 return {ok:r.ok,status:r.status,data:d};
}
export async function getUser(req){
 const h=req.headers.authorization||'';if(!h.startsWith('Bearer '))return null;
 const r=await fetch(AUTH_URL+'/auth/v1/user',{headers:{apikey:AUTH_KEY(),Authorization:h}});
 if(!r.ok)return null;const u=await r.json();
 return isVerified(u)?u:null; // unverified email = no access
}
