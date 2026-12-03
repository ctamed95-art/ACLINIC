import { useEffect, useState, useMemo } from 'react';
import { X, MessageCircle, Loader2 } from 'lucide-react';
import { appApi, ApiError } from '@/lib/api';
import type { Barber, Service, BarbershopSettings, WorkingHour, Appointment } from '@/types';
import { formatPrice, formatDate, getDayOfWeek, getTodayISO } from '@/lib/utils';
import { BookingNotice, PrivateCode } from './BookingNotice';
interface BookingModalProps {open:boolean;onClose:()=>void;barbers:Barber[];services:Service[];settings:BarbershopSettings|null;preselectedServiceId?:string|null;onConsultCode:(code:string)=>void}
interface TimeSlot {time:string;available:boolean}
interface ReservedSlot {appointment_time:string;duration_minutes:number}
// Original BookingModal sequence: load hours + occupied slots, choose service, appApi.book, then WhatsApp.
export function BookingModal({open,onClose,barbers,services,settings,preselectedServiceId,onConsultCode}:BookingModalProps){
  const [step,setStep]=useState<'details'|'confirmation'>('details');
  const [selectedService,setSelectedService]=useState('');
  const selectedBarber=barbers[0]?.id||'';
  const [selectedDate,setSelectedDate]=useState('');
  const [selectedTime,setSelectedTime]=useState('');
  const [workingHours,setWorkingHours]=useState<WorkingHour[]>([]);
  const [bookedSlots,setBookedSlots]=useState<ReservedSlot[]>([]);
  const [slotsError,setSlotsError]=useState<string|null>(null);
  const [loadingSlots,setLoadingSlots]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const [createdAppointmentId,setCreatedAppointmentId]=useState<string|null>(null);
  const [error,setError]=useState<string|null>(null);
  const [hoursError,setHoursError]=useState<string|null>(null);
  useEffect(()=>{if(open){setSelectedService(preselectedServiceId||'');setStep('details');setError(null);setSelectedTime('');setSelectedDate('');setCreatedAppointmentId(null);}},[open,preselectedServiceId]);
  useEffect(()=>{let active=true;setWorkingHours([]);setHoursError(null);if(!open||!selectedBarber)return;appApi.hours(selectedBarber).then(({hours})=>{if(active)setWorkingHours(hours)}).catch(e=>{if(active)setHoursError(e.message)});return()=>{active=false}},[open,selectedBarber]);
  useEffect(()=>{let active=true;setBookedSlots([]);setSlotsError(null);setSelectedTime('');if(!open||!selectedBarber||!selectedDate){setLoadingSlots(false);return;}setLoadingSlots(true);appApi.slots(selectedBarber,selectedDate).then(({slots})=>{if(active)setBookedSlots(slots)}).catch(e=>{if(active)setSlotsError(e.message)}).finally(()=>{if(active)setLoadingSlots(false)});return()=>{active=false}},[open,selectedBarber,selectedDate]);
  const currentService=services.find(s=>s.id===selectedService);
  const availableSlots:TimeSlot[]=useMemo(()=>{
    if(!selectedDate||!currentService?.duration_minutes)return [];
    const wh=workingHours.find(w=>w.day_of_week===getDayOfWeek(selectedDate)&&w.is_working);if(!wh)return [];
    const duration=currentService.duration_minutes,slots:TimeSlot[]=[];
    const clock=(v:string)=>{const [h,m]=v.split(':').map(Number);return h*60+m};
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/La_Paz',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
    for(const [a,b] of [[wh.start_time,wh.end_time],[wh.second_start,wh.second_end]])for(let start=clock(a);start+duration<=clock(b);start+=duration){
      const time=`${String(Math.floor(start/60)).padStart(2,'0')}:${String(start%60).padStart(2,'0')}`;
      const overlaps=bookedSlots.some(booked=>{const m=clock(booked.appointment_time);return start<m+booked.duration_minutes&&m<start+duration});
      slots.push({time,available:!overlaps&&`${selectedDate}T${time}`>now});
    }return slots;
  },[selectedDate,workingHours,currentService,bookedSlots]);
  const canSubmit=!!(selectedService&&selectedBarber&&selectedDate&&selectedTime&&!slotsError&&!hoursError&&!loadingSlots&&!submitting&&availableSlots.some(s=>s.time===selectedTime&&s.available));
  async function handleSubmit(e:React.FormEvent){e.preventDefault();if(!canSubmit)return;setSubmitting(true);setError(null);try{
    // No name, phone, treatment association or notes are persisted. The server derives duration from the service.
    const {id}=await appApi.book({service_id:selectedService,barber_id:selectedBarber,appointment_date:selectedDate,appointment_time:selectedTime});
    setCreatedAppointmentId(id);setStep('confirmation');
  }catch(err){setError(err instanceof ApiError&&err.code==='SLOT_TAKEN'?'Horario ocupado. Elige otro horario.':err instanceof Error?err.message:'No se pudo registrar la cita.');}finally{setSubmitting(false)}}
  function buildWhatsAppMessage(id:string){return `¡Hola, ACLINIC! He solicitado una cita.\nServicio: ${currentService?.name||''}\nFecha: ${formatDate(selectedDate)}\nHora: ${selectedTime} (Bolivia)\nCódigo: ${id}\nQuedo pendiente de la confirmación.`;}
  const maxDate=new Date(Date.parse(getTodayISO()+'T12:00:00Z')+60*86400000).toISOString().slice(0,10);
  if(!open)return null;
  return <div className="clinic-modal" onClick={e=>{if(e.target===e.currentTarget&&!submitting)onClose()}}><section className="clinic-card" role="dialog" aria-modal="true" aria-labelledby="booking-title"><div className="flex items-center justify-between mb-4"><h2 id="booking-title" className="text-2xl">{step==='details'?'Reserva tu cita':'Solicitud registrada'}</h2><button type="button" aria-label="Cerrar" disabled={submitting} onClick={onClose}><X/></button></div>
  {step==='details'?<form onSubmit={handleSubmit}><p className="clinic-muted">Elige servicio, fecha y hora. Guarda el código para consultar el estado de tu cita sin crear una cuenta.</p><label className="clinic-field"><span className="clinic-label">Servicio</span><select className="clinic-input" required value={selectedService} onChange={e=>{setSelectedService(e.target.value);setSelectedTime('')}}><option value="">Seleccionar</option>{services.map(s=><option key={s.id} value={s.id}>{s.name} · {formatPrice(s.price,s.price_max)}</option>)}</select></label>{currentService&&!currentService.duration_minutes&&<p role="status" className="clinic-muted">La duración debe configurarse en la administración. Contacta con ACLINIC.</p>}
  <label className="clinic-field"><span className="clinic-label">Fecha (Bolivia)</span><input type="date" className="clinic-input" min={getTodayISO()} max={maxDate} required value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></label><label className="clinic-field"><span className="clinic-label">Horario</span><select className="clinic-input" required value={selectedTime} disabled={loadingSlots||!!slotsError||!!hoursError} onChange={e=>setSelectedTime(e.target.value)}><option value="">Seleccionar horario</option>{availableSlots.map(s=><option key={s.time} value={s.time} disabled={!s.available}>{s.time}{s.available?'':' · Ocupado/no disponible'}</option>)}</select></label>{selectedDate&&currentService?.duration_minutes&&!loadingSlots&&!slotsError&&!hoursError&&!availableSlots.length&&<p className="clinic-muted">No hay horarios de atención configurados para esta fecha.</p>}{(hoursError||slotsError||error)&&<p role="alert" className="clinic-error">{hoursError||slotsError||error}</p>}
  <p className="clinic-muted">La solicitud queda pendiente de confirmación. La agenda guarda únicamente el código, fecha, hora, duración y estado. No introduzcas información médica en el sitio.</p><button className="clinic-button" disabled={!canSubmit}>{submitting?<Loader2 className="animate-spin"/>:'Registrar solicitud'}</button></form>:<div className="space-y-4" role="status"><BookingNotice status="pending" date={selectedDate} time={selectedTime}/>{createdAppointmentId&&<><PrivateCode code={createdAppointmentId}/><button type="button" className="clinic-button w-full" onClick={()=>onConsultCode(createdAppointmentId)}>Consultar mi cita</button>{settings?.whatsapp_number&&<a className="clinic-secondary w-full" href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(buildWhatsAppMessage(createdAppointmentId))}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Compartir por WhatsApp (opcional)</a>}</>}<p className="clinic-muted">Puedes volver a consultar el estado cuando quieras. No se envían avisos automáticos.</p></div>}</section></div>;
}

type BookingResult = Pick<Appointment,'id'|'status'|'appointment_date'|'appointment_time'|'duration_minutes'>;
export function BookingStatus({ initialCode = '' }: { initialCode?: string }) {
  const [code,setCode]=useState(initialCode);
  const [result,setResult]=useState<BookingResult|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{setCode(initialCode);setResult(null);setError('')},[initialCode]);
  async function consult(e:React.FormEvent) {
    e.preventDefault();if(busy||!code.trim())return;
    setBusy(true);setError('');setResult(null);
    try{setResult(await appApi.bookingStatus(code.trim()))}
    catch(e){setError(e instanceof Error?e.message:'Error de conexión.')}
    finally{setBusy(false)}
  }
  return <section className="clinic-card clinic-status-card" aria-labelledby="status-title">
    <h2 id="status-title">Consultar mi cita</h2>
    <p className="clinic-muted">Introduce el código que recibiste al reservar. No necesitas una cuenta ni WhatsApp.</p>
    <form className="space-y-3" onSubmit={consult}>
      <label className="clinic-field"><span className="clinic-label">Código privado</span><input className="clinic-input" required value={code} maxLength={36} disabled={busy} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Ingresa tu código" onChange={e=>{setCode(e.target.value);setResult(null);setError('')}}/></label>
      <button type="submit" className="clinic-button" disabled={busy||!code.trim()}>{busy?<><Loader2 size={17} className="animate-spin"/> Consultando…</>:'Consultar estado'}</button>
    </form>
    <div aria-live="polite" aria-atomic="true">{result&&<BookingNotice status={result.status} date={result.appointment_date} time={result.appointment_time}/>}</div>
    {error&&<p className="clinic-error" role="alert">{error}</p>}
    <p className="clinic-muted">El estado se actualiza al pulsar Consultar estado. Conserva tu código en privado.</p>
  </section>
}
