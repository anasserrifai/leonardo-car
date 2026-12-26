import {load,save,requireAdmin,cors,getUser,enrichCars,overlapCount,stockOf} from './_lib.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(cors(req,res))return;
 try{
  const db=await load();
  if(req.method==='GET'){
    if(!await requireAdmin(req,res))return;
    return res.json({reservations:db.reservations.slice().reverse(),cars:enrichCars(db)});
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  const u=await getUser(req); // open access: guest booking allowed, account optional
  const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const nom=String(b.nom||'').trim().slice(0,80),tel=String(b.tel||'').trim().slice(0,30);
  const car=db.cars.find(c=>c.name===b.voiture||c.id===b.voiture);
  const lieu=['Casablanca','Mohammedia','Bouznika','Aéroport Mohammed V','Aéroport Rabat-Salé'].includes(b.lieu)?b.lieu:'Casablanca';
  const debut=String(b.debut||''),fin=String(b.fin||'');
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Casablanca'});
  if(!nom||tel.replace(/\D/g,'').length<9||!car||!/^\d{4}-\d{2}-\d{2}$/.test(debut)||!/^\d{4}-\d{2}-\d{2}$/.test(fin)||fin<=debut||debut<today)
    return res.status(400).json({error:'invalid',message:'Vérifiez nom, téléphone et dates (retour après départ).'});
  const stock=stockOf(car);
  if(!car.available||stock<=0)return res.status(409).json({error:'unavailable',message:car.name+' indisponible pour le moment.'});
  // Stock: réservations pending+confirmed sur les dates demandées; plein = indisponible jusqu'au retour.
  if(overlapCount(db,car.id,debut,fin)>=stock){
    const retour=db.reservations.filter(r=>r.carId===car.id&&['pending','confirmed'].includes(r.status)&&r.debut<fin&&debut<r.fin).map(r=>r.fin).sort()[0];
    return res.status(409).json({error:'booked',message:car.name+' indisponible sur ces dates (stock épuisé'+(retour?', retour le '+retour:'')+'). Choisissez d\u2019autres dates.'});}
  const clean=(x,n)=>String(x||'').trim().slice(0,n);
  // Per-unit: requested unit must be free on dates; else assign first free unit.
  let unit=parseInt(b.unit,10);
  const busyUnits=new Set(db.reservations.filter(r=>r.carId===car.id&&['pending','confirmed'].includes(r.status)&&r.debut<fin&&debut<r.fin).map(r=>parseInt(r.unit,10)).filter(u=>u>=1&&u<=stock));
  if(unit>=1&&unit<=stock&&busyUnits.has(unit))
    return res.status(409).json({error:'unit_booked',message:car.name+' #'+unit+' indisponible sur ces dates. Choisissez une autre unité.'});
  if(!(unit>=1&&unit<=stock)){unit=0;for(let u=1;u<=stock;u++)if(!busyUnits.has(u)){unit=u;break;}}
  const r={userEmail:u?u.email:null,userId:u?u.id:null,id:'LC-'+Date.now().toString(36).toUpperCase(),nom,tel,carId:car.id,voiture:stock>1?car.name+' #'+unit:car.name,unit,lieu,debut,fin,heureDebut:clean(b.heureDebut,10),heureFin:clean(b.heureFin,10),vol:clean(b.vol,30),email:clean(b.email,120),entreprise:clean(b.entreprise,120),message:clean(b.message,600),status:'pending',createdAt:new Date().toISOString()};
  db.reservations.push(r);await save(db);
  return res.status(201).json({ok:true,reservation:r});
 }catch(e){console.error(e);return res.status(500).json({error:'server',message:'Erreur serveur, réessayez.'});}
}
