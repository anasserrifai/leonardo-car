import {load,save,requireAdmin,cors,enrichCars} from './_lib.js';
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(cors(req,res))return;
 try{
  if(req.method!=='PATCH')return res.status(405).json({error:'method'});
  if(!await requireAdmin(req,res))return;
  const db=await load();
  const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const r=db.reservations.find(x=>x.id===b.id);
  if(!r)return res.status(404).json({error:'not_found'});
  if(!['pending','confirmed','cancelled','done'].includes(b.status))return res.status(400).json({error:'status'});
  const allowed={pending:['confirmed','cancelled','done'],confirmed:['cancelled','done'],done:[],cancelled:[],refused:[]};
  if(!(allowed[r.status]||[]).includes(b.status))return res.status(409).json({error:'invalid_transition',from:r.status,to:b.status});
  r.status=b.status;r.updatedAt=new Date().toISOString();
  await save(db);
  // Retour (done) / refus (cancelled): l'unité revient au stock automatiquement (restock dérivé, pas de double retour possible: transitions done/cancelled fermées).
  const car=enrichCars(db).find(c=>c.id===r.carId);
  return res.json({ok:true,reservation:r,car,restocked:['done','cancelled'].includes(b.status)});
 }catch(e){console.error(e);return res.status(500).json({error:'server'});}
}
