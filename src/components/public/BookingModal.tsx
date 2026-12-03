import { useEffect, useState, useMemo } from 'react';
import { X, MessageCircle, Loader2 } from 'lucide-react';
import { appApi, ApiError } from '@/lib/api';
import type { Barber, Service, BarbershopSettings, WorkingHour } from '@/types';
import { formatPrice, formatDate, getDayOfWeek, getTodayISO, STATUS_LABELS } from '@/lib/utils';
interface BookingModalProps {open:boolean;onClose:()=>void;barbers:Barber[];services:Service[];settings:BarbershopSettings|null;preselectedServiceId?:string|null}
interface TimeSlot {time:string;available:boolean}
interface ReservedSlot {appointment_time:string;duration_minutes:number}
// Original BookingModal sequence: load hours + occupied slots, choose service, appApi.book, then WhatsApp.
export function BookingModal({open,onClose,barbers,services,settings,preselectedServiceId}:BookingModalProps){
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
  {step==='details'?<form onSubmit={handleSubmit}><p className="clinic-muted">Elige servicio, fecha y hora. Primero se registra la solicitud; después puedes compartir el código por WhatsApp.</p><label className="clinic-field"><span className="clinic-label">Servicio</span><select className="clinic-input" required value={selectedService} onChange={e=>{setSelectedService(e.target.value);setSelectedTime('')}}><option value="">Seleccionar</option>{services.map(s=><option key={s.id} value={s.id}>{s.name} · {formatPrice(s.price,s.price_max)}</option>)}</select></label>{currentService&&!currentService.duration_minutes&&<p role="status" className="clinic-muted">La duración debe configurarse en la administración. Consulta por WhatsApp.</p>}
  <label className="clinic-field"><span className="clinic-label">Fecha (Bolivia)</span><input type="date" className="clinic-input" min={getTodayISO()} max={maxDate} required value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></label><label className="clinic-field"><span className="clinic-label">Horario</span><select className="clinic-input" required value={selectedTime} disabled={loadingSlots||!!slotsError||!!hoursError} onChange={e=>setSelectedTime(e.target.value)}><option value="">Seleccionar horario</option>{availableSlots.map(s=><option key={s.time} value={s.time} disabled={!s.available}>{s.time}{s.available?'':' · Ocupado/no disponible'}</option>)}</select></label>{selectedDate&&currentService?.duration_minutes&&!loadingSlots&&!slotsError&&!hoursError&&!availableSlots.length&&<p className="clinic-muted">No hay horarios de atención configurados para esta fecha.</p>}{(hoursError||slotsError||error)&&<p role="alert" className="clinic-error">{hoursError||slotsError||error}</p>}
  <p className="clinic-muted">La solicitud queda pendiente de confirmación. La agenda guarda únicamente el código, fecha, hora, duración y estado. No introduzcas información médica en el sitio.</p><button className="clinic-button" disabled={!canSubmit}>{submitting?<Loader2 className="animate-spin"/>:'Registrar solicitud'}</button></form>:<div className="space-y-4"><p>Tu solicitud está pendiente de confirmación.</p><p className="break-all"><strong>Código privado:</strong> {createdAppointmentId}</p><button className="clinic-secondary" onClick={()=>createdAppointmentId&&navigator.clipboard.writeText(createdAppointmentId).catch(()=>{})}>Copiar código</button><p>{formatDate(selectedDate)} · {selectedTime}</p>{createdAppointmentId&&settings?.whatsapp_number&&<a className="clinic-button" href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(buildWhatsAppMessage(createdAppointmentId))}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Enviar código por WhatsApp</a>}<p className="clinic-muted">Conserva el código para consultar el estado. No se ha enviado ningún mensaje automáticamente.</p></div>}</section></div>;
}
export function BookingStatus(){const [code,setCode]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);return <form className="clinic-card space-y-3" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const a=await appApi.bookingStatus(code.trim());setMessage(`${STATUS_LABELS[a.status]} · ${a.appointment_date} · ${a.appointment_time}`)}catch(e){setMessage(e instanceof Error?e.message:'Error de conexión.')}finally{setBusy(false)}}}><h2 className="text-2xl">Consultar estado de tu cita</h2><label className="clinic-field"><span>Código privado</span><input className="clinic-input" required value={code} maxLength={36} onChange={e=>setCode(e.target.value)}/></label><button className="clinic-secondary" disabled={busy}>Consultar</button><p role="status">{message}</p></form>}
