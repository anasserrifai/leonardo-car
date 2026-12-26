import {authCall,getUser,isVerified,load,cors,supabaseReady,profileOf,updateProfile,reservationMatchesUser,normPhone} from './_lib.js';
const clean=d=>({access_token:d.access_token,refresh_token:d.refresh_token,expires_in:d.expires_in,user:d.user?{id:d.user.id,email:d.user.email}:null});
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');if(cors(req,res))return;
 if(!supabaseReady())return res.status(503).json({error:'auth_unavailable',message:'Service compte indisponible, réessayez.'});
 try{
  const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const action=b.action||req.query?.action;
  const email=String(b.email||'').trim().toLowerCase(),password=String(b.password||'');
  if(action==='me'){
   const u=await getUser(req);if(!u)return res.status(401).json({error:'login_required'});
   const db=await load();
   return res.json({user:{id:u.id,email:u.email},profile:profileOf(u),reservations:db.reservations.filter(r=>reservationMatchesUser(r,u)).slice().reverse()});
  }
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  if(action==='profile'||action==='update_profile'){
   const u=await getUser(req);if(!u)return res.status(401).json({error:'login_required',message:'Connectez-vous pour modifier votre profil.'});
   // Nom = username, locked. Téléphone: modifiable uniquement s'il n'a jamais été
   // renseigné; une fois enregistré, il est lié au compte et verrouillé côté serveur.
   const existing=profileOf(u),existingName=existing.name.trim();
   const requestedPhone=b.phone===undefined?existing.phone:signupPhone;
   if(existing.phoneLocked&&normPhone(requestedPhone)!==normPhone(existing.phone))
    return res.status(409).json({error:'phone_locked',message:'Numéro déjà lié à votre compte, modification impossible.',profile:existing});
   const profile={name:existingName||String(b.name||'').trim().slice(0,80),
    phone:existing.phoneLocked?existing.phone:requestedPhone,
    address:b.address===undefined?existing.address:String(b.address||'').trim().slice(0,240)};
   if(profile.name&&profile.name.length<2)return res.status(400).json({error:'name',message:'Nom complet invalide.'});
   const digits=profile.phone.replace(/\D/g,'');
   if(profile.phone&& (digits.length<9||digits.length>15||!/^[+0-9][0-9\s.\-()]*$/.test(profile.phone)))
    return res.status(400).json({error:'phone',message:'Numéro de téléphone invalide.'});
   const r=await updateProfile(req,u,profile);
   if(!r.ok)return res.status(r.status||502).json({error:'profile',message:r.data.msg||r.data.message||'Modification impossible, réessayez.'});
   return res.json({ok:true,profile:profileOf(r.data.id?r.data:{...u,user_metadata:{...(u.user_metadata||{}),...profile}}),message:'Profil enregistré.'});
  }
  if(action==='refresh'){
   const rt=String(b.refresh_token||'');if(!rt)return res.status(400).json({error:'refresh',message:'Session expirée, reconnectez-vous.'});
   const r=await authCall('token?grant_type=refresh_token',{refresh_token:rt});
   if(!r.ok||!isVerified(r.data.user))return res.status(401).json({error:'refresh',message:'Session expirée, reconnectez-vous.'});
   return res.json({ok:true,session:clean(r.data),profile:profileOf(r.data.user)});
  }
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return res.status(400).json({error:'email',message:'Email invalide.'});
  if(action==='signup'){
   if(password.length<8||!/^[A-Z]/.test(password))return res.status(400).json({error:'password',message:'Mot de passe: 8 caractères minimum, première lettre majuscule.'});
   if(String(b.name||'').trim().length<2)return res.status(400).json({error:'name',message:'Entrez votre nom complet.'});
   const signupPhone=String(b.phone||'').trim().slice(0,24),signupDigits=signupPhone.replace(/\D/g,'');
   if(signupPhone&&(signupDigits.length<9||signupDigits.length>15||!/^[+0-9][0-9\s.\-()]*$/.test(signupPhone)))return res.status(400).json({error:'phone',message:'Numéro de téléphone invalide.'});
   const r=await authCall('admin/users',{email,password,email_confirm:true,user_metadata:{name:String(b.name||'').trim().slice(0,80),phone:signupPhone}}); if(r.ok){const s2=await authCall('token?grant_type=password',{email,password}); if(s2.ok) return res.json({ok:true,session:clean(s2.data)});} const r2=await authCall('signup',{email,password,data:{name:String(b.name||'').trim().slice(0,80),phone:signupPhone,address:String(b.address||'').trim().slice(0,240)}});
   if(!r2.ok)return res.status(r2.status).json({error:'signup',message:r2.data.msg||r2.data.message||'Inscription impossible.'});
   if(r2.data.access_token)return res.json({ok:true,session:clean(r2.data)}); const s3=await authCall('token?grant_type=password',{email,password}); if(s3.ok)return res.json({ok:true,session:clean(s3.data)}); return res.json({ok:true,message:'Compte créé, connectez-vous.'});
  }
  if(action==='verify'){
   const token=String(b.code||'').trim();
   if(!/^\d{6,8}$/.test(token))return res.status(400).json({error:'code',message:'Code invalide.'});
   const r=await authCall('verify',{type:'signup',email,token});
   if(!r.ok)return res.status(r.status).json({error:'verify',message:r.data.msg||r.data.message||'Code incorrect ou expiré.'});
   return res.json({ok:true,session:clean(r.data)});
  }
  if(action==='resend'){
   const r=await authCall('resend',{type:'signup',email});
   if(!r.ok)return res.status(r.status).json({error:'resend',message:r.data.msg||r.data.message||'Renvoi impossible.'});
   return res.json({ok:true,message:'Nouveau code envoyé.'});
  }
  if(action==='signin'){
   const r=await authCall('token?grant_type=password',{email,password});
   if(!r.ok)return res.status(r.status).json({error:'signin',message:r.data.error_description||r.data.msg||r.data.message||'Email ou mot de passe incorrect.'});
   const loginPhone=String(b.phone||'').trim().slice(0,24),loginDigits=loginPhone.replace(/\D/g,'');
   if(loginPhone&&loginDigits.length>=9&&loginDigits.length<=15&&/^[+0-9][0-9\s.\-()]*$/.test(loginPhone)){
    const u=r.data.user,existing=profileOf(u);
    if(u&&!existing.phoneLocked)await updateProfile({headers:{authorization:'Bearer '+r.data.access_token}},u,{name:existing.name,phone:loginPhone,address:existing.address});
   }
   return res.json({ok:true,session:clean(r.data)});
  }
  if(action==='forgot'){
   const r=await authCall('recover',{email});
   if(!r.ok)return res.status(r.status).json({error:'forgot',message:r.data.msg||r.data.message||'Impossible.'});
   return res.json({ok:true,message:'Email de réinitialisation envoyé.'});
  }
  return res.status(400).json({error:'action'});
 }catch(e){console.error(e);return res.status(500).json({error:'server',message:'Erreur serveur, réessayez.'});}
}
