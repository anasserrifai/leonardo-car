import {load,save,requireAdmin,cors,enrichCars} from './_lib.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(cors(req,res))return;
 try{
  // open access: fleet is public, no sign in/up
  const db=await load();
  if(req.method==='GET'){
    const busy=db.reservations.filter(r=>['pending','confirmed'].includes(r.status))
      .map(r=>({carId:r.carId,debut:r.debut,fin:r.fin,unit:r.unit||null}));
    return res.json({cars:enrichCars(db),busy});
  }
  if(req.method==='PUT'){
    if(!await requireAdmin(req,res))return;
    const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
    const car=db.cars.find(c=>c.id===b.id); if(!car)return res.status(404).json({error:'car_not_found'});
    if(typeof b.available==='boolean')car.available=b.available;
    if(b.stock!==undefined){const st=parseInt(b.stock,10);if(!Number.isFinite(st)||st<0||st>999)return res.status(400).json({error:'stock',message:'Stock invalide (0 à 999).'});car.stock=st;}
    if(b.price===null||b.price==='')car.price=null;
    else if(b.price!==undefined){const p=Number(b.price);if(!(p>0))return res.status(400).json({error:'price'});car.price=p;}
    await save(db);return res.json({ok:true,car:enrichCars(db).find(c=>c.id===car.id)});
  }
  return res.status(405).json({error:'method'});
 }catch(e){console.error(e);return res.status(500).json({error:'server'});}
}
