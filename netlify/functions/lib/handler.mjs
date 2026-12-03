import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import catalog from './catalog.json' with {type:'json'};
import { sanitizeImage } from './image.mjs';
import { createHmac } from 'node:crypto';

const SESSION_COOKIE = 'aclinic_v8_admin';
const ACTIVE = new Set(['pending', 'confirmed']);
const STATUSES = new Set(['pending', 'confirmed', 'completed', 'cancelled', 'denied']);
const SESSION_LIFE_MS = 4 * 60 * 60 * 1000;
const CLINIC_ID='10000000-0000-4000-8000-000000000001';
const DEFAULT_SETTINGS = {
  id: '00000000-0000-4000-8000-000000000001', shop_name: 'ACLINIC',
  phone: '75040685', whatsapp_number: '59175040685',
  address:'Segundo Anillo, Avenida Beni', opening_hours_text:'8:30–12:30 / 14:30–19:30 (días a confirmar)', instagram:null, primary_color:'#655442'
};
const serviceId=n=>`20000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const isCode=v=>typeof v==='string'&&(/^[a-f0-9]{24}$/.test(v)||/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v));
const allowed=(b,fields)=>{if(Object.keys(b).some(k=>!fields.includes(k)))bad('No se admiten datos personales ni campos adicionales.');};
const windowsDefault=[['08:30','12:30'],['14:30','19:30']];
class ApiError extends Error {
  constructor(message, status=400, code='INVALID') { super(message); this.status=status; this.code=code; }
}
const bad = (msg) => { throw new ApiError(msg); };
const text = (v, max=200) => typeof v==='string' ? v.trim().slice(0,max) : '';
const isUUID = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const isDate = (v) => typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T12:00:00Z`).toISOString().slice(0,10)===v;
const timeToMinutes = (v) => {
  if (typeof v!=='string' || !/^([01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(v)) return NaN;
  const [h,m] = v.split(':').map(Number); return h * 60 + m;
};
const timeValue = (n) => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
const nowISO = () => new Date().toISOString();
const hash = (v) => createHash('sha256').update(v).digest('hex');
const todayBrazil = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/La_Paz',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const minutesBrazil = () => {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'America/La_Paz',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const get = (part) => Number(parts.find((p)=>p.type===part)?.value ?? 0);
  return get('hour')*60+get('minute');
};
const dayOfWeek = (date) => new Date(`${date}T12:00:00Z`).getUTCDay();
const response = (body, status=200, extra={}) => new Response(JSON.stringify(body), {status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff', ...extra}});
const cookie = (token, age) => `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/.netlify/functions/api; Max-Age=${age}`;

const listRows = async (store, prefix) => {
  const { blobs } = await store.list({prefix});
  const rows = await Promise.all(blobs.map(({key}) => store.get(key, {type:'json'})));
  return rows.filter(Boolean);
};
const getJSON = (store,key) => store.get(key,{type:'json'});
const setJSON = (store,key,value,options) => store.setJSON(key,value,options);

async function getShopSettings(store) { return await getJSON(store,'settings/shop') || DEFAULT_SETTINGS; }

// Stable seed keys, as in the original. Import existing ACLINIC data once, without deleting it.
async function initialize(store) {
  if (await store.get('meta/aclinic-v8')) return;
  const leaseKey='meta/aclinic-v8-migration-lock';
  const prior=await store.getWithMetadata(leaseKey,{type:'json'});
  if(prior?.data.until>Date.now()){for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,200));if(await store.get('meta/aclinic-v8'))return;}throw new ApiError('Preparando la agenda. Recarga en unos segundos.',503);}
  const lease=await store.setJSON(leaseKey,{until:Date.now()+10*60*1000},prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true});
  if(!lease.modified){for(let i=0;i<20;i++){await new Promise(r=>setTimeout(r,200));if(await store.get('meta/aclinic-v8'))return;}throw new ApiError('Preparando la agenda. Recarga en unos segundos.',503);}
  try {
  if(await store.get('meta/aclinic-v8'))return;
  const legacy=await getJSON(store,'schedule-v5');
  const blocks=legacy?[]:((await getJSON(store,'blocks'))?.items||[]);
  const settings=legacy?.settings;
  await setJSON(store,'settings/shop',DEFAULT_SETTINGS,{onlyIfNew:true});
  await setJSON(store,`barber/${CLINIC_ID}`,{id:CLINIC_ID,name:'ACLINIC',bio:null,avatar_color:'#655442',is_active:true,created_at:'2026-11-20T00:00:00.000Z'},{onlyIfNew:true});
  for(let dow=0;dow<7;dow++) {
    const day=settings?.days?.[dow]; const windows=day?.windows||windowsDefault;
    await setJSON(store,`hours/${CLINIC_ID}/${dow}`,{id:`${CLINIC_ID}-${dow}`,barber_id:CLINIC_ID,day_of_week:dow,start_time:windows[0][0],end_time:windows[0][1],second_start:windows[1][0],second_end:windows[1][1],is_working:day?.active===true},{onlyIfNew:true});
  }
  for(const base of catalog){
    const v=settings?.services?.find(x=>x.id===base.id)||base;
    await setJSON(store,`service/${serviceId(base.id)}`,{id:serviceId(base.id),name:v.name,description:null,price:v.min===null?null:v.min*100,price_max:v.max===null?null:v.max*100,duration_minutes:v.duration??null,is_active:v.active!==false,created_at:'2026-11-20T00:00:00.000Z'},{onlyIfNew:true});
  }
  for(const x of [...(legacy?.items||[]),...blocks.map(x=>({...x,status:'confirmed',source:'manual'}))]){
    if(!isCode(x.id)||!isDate(x.date)||!Number.isFinite(timeToMinutes(x.time))||timeToMinutes(x.time)%5||!Number.isInteger(x.duration)||x.duration%5||x.duration<5||x.duration>240||!STATUSES.has(x.status))throw new Error('Registro anterior inválido: migración detenida.');
    const a={id:x.id,barber_id:CLINIC_ID,service_id:null,appointment_date:x.date,appointment_time:x.time,duration_minutes:x.duration,status:x.status,source:x.source==='web'?'web':'manual',created_at:nowISO(),updated_at:nowISO()};
    if(ACTIVE.has(a.status))for(const key of lockKeys(CLINIC_ID,x.date,timeToMinutes(x.time),x.duration)){
      const r=await store.set(key,a.id,{onlyIfNew:true});if(!r.modified&&await store.get(key)!==a.id)throw new Error('Conflicto en migración: datos anteriores preservados.');
    }
    await setJSON(store,appointmentKey(a),a,{onlyIfNew:true});
  }
  await store.set('meta/aclinic-v8','1',{onlyIfNew:true});
  } finally { await store.delete(leaseKey); }
}

export function passwordHash(value,salt=randomBytes(16).toString('hex')) {return `scrypt:${salt}:${scryptSync(value,salt,64).toString('hex')}`;}
function passwordIsValid(value,env) {
  if (typeof value !== 'string' || value.length>256 || !/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(env.ACLINIC_ADMIN_HASH||'')) return false;
  const expected=Buffer.from(env.ACLINIC_ADMIN_HASH);
  const actual=Buffer.from(passwordHash(value,env.ACLINIC_ADMIN_HASH.split(':')[1]));
  return timingSafeEqual(actual,expected);
}
const sessionHash=(token,env)=>createHmac('sha256',env.ACLINIC_SESSION_SECRET||'').update(token).digest('hex');
const extractToken = (req) => {
  const chunk = (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(`${SESSION_COOKIE}=`));
  return chunk?.slice(SESSION_COOKIE.length+1) || '';
};
async function readSession(store,req,env) {
  const token=extractToken(req);
  if(!/^[a-f0-9]{64}$/.test(token)) return false;
  const record=await getJSON(store,`session/${sessionHash(token,env)}`);
  return !!record && record.exp>Date.now();
}
async function loginThrottle(store,req) {
  const ip = req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const prefix=`attempts/${hash(ip).slice(0,32)}/`;
  const keys = (await store.list({prefix})).blobs;
  const recent=keys.filter(({key})=> Number(key.slice(prefix.length).split('-')[0]) > Date.now()-15*60*1000);
  return {prefix, blocked:recent.length>=10};
}
async function rateLimit(store,key,max,windowMs){
  for(let i=0;i<12;i++){const now=Date.now(),r=await store.getWithMetadata('rate/'+key,{type:'json'}),v=r?.data||{start:now,count:0};if(now-v.start>=windowMs){v.start=now;v.count=0;}if(v.count>=max)throw new ApiError('Demasiados intentos. Intenta más tarde.',429,'RATE_LIMIT');v.count++;if((await store.setJSON('rate/'+key,v,r?{onlyIfMatch:r.etag}:{onlyIfNew:true})).modified)return;}throw new ApiError('Servicio ocupado. Intenta más tarde.',503);
}
async function getBarbers(store,publicOnly=false) {
  const rows=await listRows(store,'barber/');
  return rows.filter(b=> !publicOnly || b.is_active).sort((a,b)=>a.created_at.localeCompare(b.created_at));
}
async function getServices(store,publicOnly=false) {
  const rows=await listRows(store,'service/');
  return rows.filter(s=>!publicOnly||s.is_active).sort((a,b)=>a.id.localeCompare(b.id));
}
async function getHours(store,id) {
  if(!isUUID(id)) bad('Agenda inválida.');
  return listRows(store,`hours/${id}/`);
}
async function appointments(store,date='') {
  if(date && !isDate(date)) bad('Fecha inválida.');
  return listRows(store,date?`appointment/${date}/`:'appointment/');
}
const appointmentKey=(a)=>`appointment/${a.appointment_date}/${a.id}`;
const lockKeys=(barber,date,start,duration)=>{
  const keys=[];
  for(let m=start; m<start+duration; m+=5) keys.push(`taken/${barber}/${date}/${timeValue(m)}`);
  return keys;
};
async function takeLocks(store,keys,owner) {
  const acquired=[];
  try {
    for (const key of keys) {
      const {modified}=await store.set(key,owner,{onlyIfNew:true});
      if(!modified) throw new ApiError('Horario ocupado. Elige otro horario.',409,'SLOT_TAKEN');
      acquired.push(key);
    }
  } catch (err) {
    await releaseLocks(store,acquired,owner);
    throw err;
  }
}
async function releaseLocks(store,keys,owner) {
  for (const key of keys) {
    // A booking owns only the keys it acquired. Other reservations must never be deleted.
    if(await store.get(key)===owner) await store.delete(key);
  }
}
function fits(wh,start,duration,grid=true){
  if(!wh?.is_working)return false;
  return [[wh.start_time,wh.end_time],[wh.second_start,wh.second_end]].some(([a,b])=>{
    const m=timeToMinutes(a),end=timeToMinutes(b);return Number.isFinite(m)&&start>=m&&start+duration<=end&&(!grid||(start-m)%duration===0);
  });
}
async function validateBooking(store,date,time,duration,grid=true,horizon=60){
  const start=timeToMinutes(time);
  if(!isDate(date)||!Number.isFinite(start)||start%5!==0||!Number.isInteger(duration)||duration<5||duration>240||duration%5!==0)bad('Datos del horario inválidos.');
  const ahead=(Date.parse(`${date}T12:00:00Z`)-Date.parse(`${todayBrazil()}T12:00:00Z`))/86400000;
  if(ahead<0||ahead>horizon||(ahead===0&&start<=minutesBrazil()))bad('Selecciona un horario futuro.');
  const wh=(await getHours(store,CLINIC_ID)).find(h=>h.day_of_week===dayOfWeek(date));
  if(!fits(wh,start,duration,grid))bad('Horario fuera de la disponibilidad.');
  return start;
}
async function book(store,data) {
  allowed(data,['barber_id','service_id','appointment_date','appointment_time']);
  const barber_id=text(data.barber_id,64),service_id=text(data.service_id,64),date=data.appointment_date,time=data.appointment_time;
  if(barber_id!==CLINIC_ID||!isUUID(service_id))bad('Servicio no disponible.');
  const [barber,service]=await Promise.all([getJSON(store,`barber/${barber_id}`),getJSON(store,`service/${service_id}`)]);
  if(!barber?.is_active||!service?.is_active||!service.duration_minutes)bad('La duración del servicio aún no está configurada. Contacta con ACLINIC.');
  const duration=service.duration_minutes;
  const start=await validateBooking(store,date,time,duration);
  const id=randomUUID();
  const keys=lockKeys(barber_id,date,start,duration);
  await takeLocks(store,keys,id);
  const created=nowISO();
  // The original booking flow persists first. Do not link a treatment or patient identity to the stored reservation.
  const appt={id,barber_id,service_id:null,appointment_date:date,appointment_time:timeValue(start),status:'pending',source:'web',created_at:created,updated_at:created,duration_minutes:duration};
  try {const result=await setJSON(store,appointmentKey(appt),appt,{onlyIfNew:true});if(!result.modified)throw Error('Duplicate ID');}
  catch(err){await releaseLocks(store,keys,id);throw err;}
  return id;
}
// Additional actions expressly requested: confirmed recurring slots and rescheduling.
async function addFixed(store,body){
  allowed(body,['appointment_date','appointment_time','duration_minutes','weeks']);
  const weeks=body.weeks??1;if(!Number.isInteger(weeks)||weeks<1||weeks>12)bad('Repeticiones: 1 a 12.');
  if(!isDate(body.appointment_date))bad('Fecha inválida.');
  const batch=[];
  for(let i=0;i<weeks;i++){
    const date=new Date(Date.parse(body.appointment_date+'T12:00:00Z')+i*7*86400000).toISOString().slice(0,10);
    const start=await validateBooking(store,date,body.appointment_time,body.duration_minutes,false,90);
    const a={id:randomUUID(),barber_id:CLINIC_ID,service_id:null,appointment_date:date,appointment_time:timeValue(start),duration_minutes:body.duration_minutes,status:'confirmed',source:'manual',created_at:nowISO(),updated_at:nowISO()};
    batch.push({a,keys:lockKeys(CLINIC_ID,date,start,a.duration_minutes)});
  }
  const acquired=[],written=[];
  try {for(const x of batch){await takeLocks(store,x.keys,x.a.id);acquired.push(x);}
    for(const x of batch){const r=await setJSON(store,appointmentKey(x.a),x.a,{onlyIfNew:true});if(!r.modified)throw Error('Duplicate ID');written.push(x);}
  } catch(e){for(const x of written)await store.delete(appointmentKey(x.a));for(const x of acquired)await releaseLocks(store,x.keys,x.a.id);throw e;}
  return batch.map(x=>x.a.id);
}
async function moveAppointment(store,body){
  allowed(body,['id','appointment_date','new_date','new_time']);
  if(!isCode(body.id)||!isDate(body.appointment_date))bad('Cita inválida.');
  const oldKey=`appointment/${body.appointment_date}/${body.id}`,a=await getJSON(store,oldKey);
  if(!a||!ACTIVE.has(a.status))throw new ApiError('Cita no disponible.',404);
  const start=await validateBooking(store,body.new_date,body.new_time,a.duration_minutes,false,90);
  const oldKeys=lockKeys(CLINIC_ID,a.appointment_date,timeToMinutes(a.appointment_time),a.duration_minutes);
  const newKeys=lockKeys(CLINIC_ID,body.new_date,start,a.duration_minutes);
  const added=newKeys.filter(k=>!oldKeys.includes(k));
  const moved={...a,appointment_date:body.new_date,appointment_time:timeValue(start),updated_at:nowISO()};
  const newKey=appointmentKey(moved);
  await takeLocks(store,added,a.id);
  try {if(newKey!==oldKey){const r=await setJSON(store,newKey,moved,{onlyIfNew:true});if(!r.modified)throw new ApiError('Cita duplicada.',409);try{await store.delete(oldKey);}catch(e){await store.delete(newKey);throw e;}}else await setJSON(store,oldKey,moved);}
  catch(e){await releaseLocks(store,added,a.id);throw e;}
  await releaseLocks(store,oldKeys.filter(k=>!newKeys.includes(k)),a.id);
}
async function withAppointmentLock(store,id,fn){
  if(!isCode(id))bad('Cita inválida.');
  const key=`admin-lock/${id}`,r=await store.set(key,'1',{onlyIfNew:true});if(!r.modified)throw new ApiError('La cita se está actualizando. Intenta de nuevo.',409);
  try{return await fn();}finally{await store.delete(key);}
}
async function fullAppointments(store,status) {
  const raw=await appointments(store);
  return raw.filter(a=>!status||a.status===status)
    .sort((a,b)=>b.appointment_date.localeCompare(a.appointment_date)||b.appointment_time.localeCompare(a.appointment_time));
}
async function adminChangeStatus(store,body) {
  const id=body.id, date=body.appointment_date, status=body.status;
  if(!isCode(id)||!isDate(date)||!STATUSES.has(status)) bad('Datos inválidos.');
  const key=`appointment/${date}/${id}`;
  const appt=await getJSON(store,key);
  if(!appt) throw new ApiError('Cita no encontrada.',404,'NOT_FOUND');
  if(appt.status===status) return;
  if(!ACTIVE.has(appt.status))throw new ApiError('Cita cerrada.',409);
  if(status==='denied'&&appt.status!=='pending')bad('Solo se rechazan solicitudes pendientes.');
  const keys=lockKeys(appt.barber_id,date,timeToMinutes(appt.appointment_time),appt.duration_minutes);
  if(!ACTIVE.has(appt.status)&&ACTIVE.has(status)) await takeLocks(store,keys,id);
  try { await setJSON(store,key,{...appt,status,updated_at:nowISO()}); }
  catch(err){if(!ACTIVE.has(appt.status)&&ACTIVE.has(status)) await releaseLocks(store,keys,id);throw err;}
  if(ACTIVE.has(appt.status)&&!ACTIVE.has(status)) await releaseLocks(store,keys,id);
}
async function deleteAppointment(store,appt) {
  await store.delete(appointmentKey(appt));
  if (ACTIVE.has(appt.status)) await releaseLocks(store,lockKeys(appt.barber_id,appt.appointment_date,timeToMinutes(appt.appointment_time),appt.duration_minutes),appt.id);
}
const normalizeHours=(hours,barber_id)=>{
  if(!Array.isArray(hours)) return [];
  const seen=new Set();
  return hours.map(h=>{
    const dow=Number(h.day_of_week),start=timeToMinutes(h.start_time),end=timeToMinutes(h.end_time);
    if(!Number.isInteger(dow)||dow<0||dow>6||seen.has(dow)||!Number.isFinite(start)||!Number.isFinite(end)||start%5!==0||end%5!==0||start>=end) bad('Horarios de trabajo inválidos (intervalos de 5 minutos).');
    const ss=timeToMinutes(h.second_start),se=timeToMinutes(h.second_end);
    if(!Number.isFinite(ss)||!Number.isFinite(se)||ss%5||se%5||ss<end||ss>=se)bad('Segundo turno inválido.');
    seen.add(dow);
    return {id:`${barber_id}-${dow}`,barber_id,day_of_week:dow,start_time:timeValue(start),end_time:timeValue(end),second_start:timeValue(ss),second_end:timeValue(se),is_working:h.is_working===true};
  });
};
async function changeGallery(store,fn){for(let i=0;i<12;i++){const r=await store.getWithMetadata('gallery',{type:'json'});const v=r?.data||{items:[]};fn(v.items);const w=await store.setJSON('gallery',v,r?{onlyIfMatch:r.etag}:{onlyIfNew:true});if(w.modified)return;}throw new ApiError('Galería actualizada por otra sesión.',409);}

export function createHandler(getStore, env=process.env, processImage=sanitizeImage) {
  return async function handler(req) {
    const url=new URL(req.url), op=url.searchParams.get('op')||'';
    try {
      if(!['GET','POST'].includes(req.method)) throw new ApiError('Método inválido.',405);
      if(req.method==='POST') {
        const origin=req.headers.get('origin');
        if(origin!==url.origin||req.headers.get('sec-fetch-site')==='cross-site') throw new ApiError('Origen no autorizado.',403,'ORIGIN');
        if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new ApiError('Use JSON.',415);
        if(Number(req.headers.get('content-length')||0)>(op==='gallery-upload'?800000:12000)) throw new ApiError('Datos demasiado grandes.',413);
      }
      const store=getStore();
      if(op==='health' && req.method==='GET') return response({ok:true});
      if(!['session','login','logout','gallery','photo','gallery-upload','gallery-delete'].includes(op))await initialize(store);
      let body={};
      if(req.method==='POST') {try{const data=await req.text();if(data.length>(op==='gallery-upload'?800000:12000)) throw new ApiError('Datos demasiado grandes.',413);body=JSON.parse(data||'{}');if(!body||typeof body!=='object'||Array.isArray(body)) bad('Datos inválidos.');}catch(e){if(e instanceof ApiError) throw e;bad('JSON inválido.');}}
      if(op==='login' && req.method==='POST') {
        await rateLimit(store,'login-global',40,900000);const {prefix,blocked}=await loginThrottle(store,req);
        if(blocked) throw new ApiError('Demasiados intentos. Intenta más tarde.',429,'RATE_LIMIT');
        if(!env.ACLINIC_ADMIN_LOGIN||!env.ACLINIC_SESSION_SECRET||env.ACLINIC_SESSION_SECRET.length<48||!/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(env.ACLINIC_ADMIN_HASH||''))throw new ApiError('Acceso administrativo no configurado.',503);
        if(text(body.username,100)!==env.ACLINIC_ADMIN_LOGIN || !passwordIsValid(body.password,env)) {
          await store.set(`${prefix}${Date.now()}-${randomUUID()}`,'1',{onlyIfNew:true});
          throw new ApiError('Credenciales incorrectas.',401,'INVALID_LOGIN');
        }
        const token=randomBytes(32).toString('hex');
        await setJSON(store,`session/${sessionHash(token,env)}`,{exp:Date.now()+SESSION_LIFE_MS},{onlyIfNew:true});
        return response({authenticated:true},200,{'Set-Cookie':cookie(token,SESSION_LIFE_MS/1000)});
      }
      if(op==='logout' && req.method==='POST') {
        const token=extractToken(req);
        if(/^[a-f0-9]{64}$/.test(token)) await store.delete(`session/${sessionHash(token,env)}`);
        return response({authenticated:false},200,{'Set-Cookie':cookie('',0)});
      }
      if(op==='session' && req.method==='GET') return response({authenticated:await readSession(store,req,env)});
      if(op==='public' && req.method==='GET') {
        const [barbers,services,settings]=await Promise.all([getBarbers(store,true),getServices(store,true),getShopSettings(store)]);
        return response({barbers,services,settings});
      }
      if(op==='hours' && req.method==='GET') {
        const id=url.searchParams.get('barber_id');
        if(id!==CLINIC_ID)bad('Agenda inválida.');
        const barber=await getJSON(store,`barber/${id}`);
        if(id!==CLINIC_ID||!barber) throw new ApiError('Agenda no disponible.',404,'NOT_FOUND');
        return response({hours:await getHours(store,id)});
      }
      if(op==='slots' && req.method==='GET') {
        const id=url.searchParams.get('barber_id'),date=url.searchParams.get('date');
        if(id!==CLINIC_ID||!isDate(date)) bad('Consulta inválida.');
        const rows=await appointments(store,date);
        return response({slots:rows.filter(a=>a.barber_id===id&&ACTIVE.has(a.status)).map(a=>({appointment_time:a.appointment_time,duration_minutes:a.duration_minutes}))});
      }
      if(op==='book' && req.method==='POST'){await rateLimit(store,'book-global',100,3600000);await rateLimit(store,'book-'+hash(req.headers.get('x-nf-client-connection-ip')||'unknown'),10,3600000);return response({id:await book(store,body)},201);}
      if(op==='booking-status' && req.method==='POST'){
        allowed(body,['id']);if(!isCode(body.id))bad('Código inválido.');await rateLimit(store,'status-'+hash(req.headers.get('x-nf-client-connection-ip')||'unknown'),30,3600000);
        const a=(await appointments(store)).find(a=>a.id===body.id&&a.source==='web');
        if(!a)throw new ApiError('Solicitud no encontrada.',404);
        return response({id:a.id,status:a.status,appointment_date:a.appointment_date,appointment_time:a.appointment_time,duration_minutes:a.duration_minutes});
      }
      if(op==='gallery' && req.method==='GET')return response({photos:((await getJSON(store,'gallery'))?.items||[]).map(({id,caption})=>({id,caption}))});
      if(op==='photo' && req.method==='GET'){
        const id=url.searchParams.get('id');if(!isCode(id))bad('Foto inválida.');const x=((await getJSON(store,'gallery'))?.items||[]).find(x=>x.id===id);
        if(!x)throw new ApiError('Foto no encontrada.',404);return new Response(Buffer.from(x.image,'base64'),{headers:{'Content-Type':'image/webp','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
      }
      // All operations below are private: never expose client names or phone numbers to anonymous visitors.
      if(!await readSession(store,req,env)) throw new ApiError('Acceso administrativo necesario.',401,'UNAUTHORIZED');
      if(op==='appointments' && req.method==='GET') return response({appointments:await fullAppointments(store,url.searchParams.get('status')||'')});
      if(op==='appointment-status' && req.method==='POST') {await withAppointmentLock(store,body.id,()=>adminChangeStatus(store,body));return response({ok:true});}
      if(op==='appointment-move' && req.method==='POST'){await withAppointmentLock(store,body.id,()=>moveAppointment(store,body));return response({ok:true});}
      if(op==='appointment-add' && req.method==='POST')return response({ids:await addFixed(store,body)},201);
      if(op==='gallery-upload' && req.method==='POST'){
        allowed(body,['image','caption','authorized']);if(body.authorized!==true||typeof body.caption!=='string'||!body.caption.trim()||body.caption.length>100||typeof body.image!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image))bad('Imagen o autorización no válida.');
        let image;try{image=await processImage(Buffer.from(body.image.split(',')[1],'base64'));}catch{bad('Imagen inválida o procesamiento no disponible.');}
        if(image.length>300000)bad('Imagen demasiado grande.');const id=randomUUID();
        await changeGallery(store,items=>{if(items.length>=12)bad('Galería llena.');items.push({id,caption:body.caption.trim(),image:image.toString('base64')});});return response({id},201);
      }
      if(op==='gallery-delete' && req.method==='POST'){await changeGallery(store,items=>{const i=items.findIndex(x=>x.id===body.id);if(i<0)bad('Foto no encontrada.');items.splice(i,1);});return response({ok:true});}

      if(op==='appointment-delete' && req.method==='POST') {
        if(!isCode(body.id)||!isDate(body.appointment_date)) bad('Datos inválidos.');
        const appt=await getJSON(store,`appointment/${body.appointment_date}/${body.id}`);
        if(!appt) throw new ApiError('Cita no encontrada.',404,'NOT_FOUND');
        await withAppointmentLock(store,body.id,async()=>{const current=await getJSON(store,appointmentKey(appt));if(!current)throw new ApiError('Cita no encontrada.',404);await deleteAppointment(store,current);});return response({ok:true});
      }
      if(op==='barbers' && req.method==='GET') return response({barbers:await getBarbers(store)});
      if(op==='barber-save' && req.method==='POST') {
        if(body.id!==CLINIC_ID)bad('Agenda de la clínica inválida.');
        const barber=await getJSON(store,`barber/${CLINIC_ID}`),hours=normalizeHours(body.hours,CLINIC_ID);
        if(hours.length!==7)bad('Configura los siete días.');
        for(const wh of hours)await setJSON(store,`hours/${CLINIC_ID}/${wh.day_of_week}`,wh);
        return response({barber});
      }
      if(op==='services' && req.method==='GET') return response({services:await getServices(store)});
      if(op==='service-save' && req.method==='POST') {
        const id=body.id||randomUUID();if(!isUUID(id)) bad('Servicio inválido.');
        const old=await getJSON(store,`service/${id}`);
        if(body.id && !old) throw new ApiError('Servicio no encontrado.',404);
        const name=text(body.name,120),price=body.price,price_max=body.price_max??price,duration=body.duration_minutes;
        if(name.length<2||!(price===null&&price_max===null||Number.isInteger(price)&&price>=0&&price<=10000000&&Number.isInteger(price_max)&&price_max>=price&&price_max<=10000000)||!(duration===null||Number.isInteger(duration)&&duration>=5&&duration<=240&&duration%5===0)) bad('Indica nombre, precio y duración válida (múltiplo de 5 minutos).');
        const service={id,name,description:text(body.description,500)||null,price,price_max,duration_minutes:duration,is_active:body.is_active!==false,created_at:old?.created_at||nowISO()};
        await setJSON(store,`service/${id}`,service,old?{}:{onlyIfNew:true});return response({service});
      }
      if(op==='service-delete' && req.method==='POST') {
        if(!isUUID(body.id)) bad('Servicio inválido.');
        await store.delete(`service/${body.id}`);return response({ok:true});
      }
      if(op==='settings' && req.method==='GET') return response({settings:await getShopSettings(store)});
      throw new ApiError('Ruta no encontrada.',404,'NOT_FOUND');
    } catch (err) {
      if(!(err instanceof ApiError)) console.error('Error interno ACLINIC',err?.name||'Error');
      return response({error:err instanceof ApiError?err.message:'Error del servicio. Intenta nuevamente.',code:err instanceof ApiError?err.code:'INTERNAL'},err instanceof ApiError?err.status:500);
    }
  };
}
