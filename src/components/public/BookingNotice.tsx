import { useState } from 'react';
import { CalendarDays, CalendarCheck, Clock, Copy, Check, Info, XCircle } from 'lucide-react';
import type { AppointmentStatus } from '@/types';
import { formatTime, STATUS_LABELS } from '@/lib/utils';

const details: Record<AppointmentStatus, { title: string; description: string; tone: string }> = {
  pending: { title: 'Solicitud registrada', description: 'Tu cita está pendiente de confirmación. Consulta el estado con tu código privado.', tone: 'pending' },
  confirmed: { title: '¡Cita confirmada!', description: 'Tu cita ha sido confirmada por ACLINIC. Te esperamos.', tone: 'confirmed' },
  completed: { title: 'Cita realizada', description: 'Esta cita figura como realizada.', tone: 'confirmed' },
  denied: { title: 'Solicitud rechazada', description: 'Esta solicitud no fue aceptada. Puedes solicitar otro horario.', tone: 'closed' },
  cancelled: { title: 'Cita cancelada', description: 'Esta cita ya no está activa. Puedes solicitar un nuevo horario.', tone: 'closed' },
};

export function BookingNotice({ status, date, time }: { status: AppointmentStatus; date: string; time: string }) {
  const item = details[status];
  const Icon = item.tone === 'confirmed' ? CalendarCheck : item.tone === 'closed' ? XCircle : Info;
  const formattedDate = new Intl.DateTimeFormat('es-BO', {weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
  return <div className={`clinic-booking-notice clinic-notice-${item.tone}`}>
    <div className="clinic-notice-heading"><span className="clinic-notice-icon"><Icon size={25} aria-hidden="true"/></span><div><span className="clinic-notice-label">ACLINIC · {STATUS_LABELS[status]}</span><h3>{item.title}</h3></div></div>
    <p>{item.description}</p>
    <div className="clinic-notice-details"><span><CalendarDays size={17} aria-hidden="true"/>{formattedDate}</span><span><Clock size={17} aria-hidden="true"/>{formatTime(time)} · Hora de Bolivia</span></div>
  </div>;
}

export function PrivateCode({ code }: { code: string }) {
  const [feedback, setFeedback] = useState('');
  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard');
      await navigator.clipboard.writeText(code);
      setFeedback('Código copiado.');
    } catch { setFeedback('No se pudo copiar automáticamente. Selecciona el código y cópialo manualmente.'); }
  }
  return <div className="clinic-private-code">
    <span className="clinic-label">Código privado de tu cita</span>
    <code>{code}</code>
    <button type="button" className="clinic-secondary" onClick={copy}>{feedback === 'Código copiado.' ? <Check size={16} aria-hidden="true"/> : <Copy size={16} aria-hidden="true"/>} Copiar código</button>
    <p role="status" className="clinic-muted">{feedback || 'Guárdalo en un lugar seguro. No necesitas una cuenta.'}</p>
  </div>;
}
