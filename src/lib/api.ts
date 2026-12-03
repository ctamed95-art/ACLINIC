import type { Appointment, AppointmentStatus, Barber, Service, WorkingHour, BarbershopSettings } from '@/types';

const ENDPOINT = '/.netlify/functions/api';

export class ApiError extends Error {
  constructor(message: string, public code: string, public status: number) { super(message); }
}

async function call<T>(op: string, payload?: object, query?: Record<string,string>): Promise<T> {
  const url = new URL(ENDPOINT, window.location.origin);
  url.searchParams.set('op', op);
  if(query) Object.entries(query).forEach(([key,value])=> url.searchParams.set(key,value));
  let response: Response;
  try {
    response = await fetch(url, {
      method: payload === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: payload === undefined ? undefined : {'Content-Type':'application/json'},
      body: payload === undefined ? undefined : JSON.stringify(payload),
    });
  } catch {
    throw new ApiError('No se pudo conectar al servidor. Comprueba tu conexión.', 'NETWORK', 0);
  }
  let result: {error?:string,code?:string} & Record<string,unknown>;
  try { result = await response.json(); }
  catch { throw new ApiError('Respuesta inválida del servidor.', 'SERVER', response.status); }
  if(!response.ok) throw new ApiError(result.error || 'No se pudieron guardar los datos.', result.code || 'SERVER', response.status);
  return result as unknown as T;
}

export const appApi = {
  session: () => call<{authenticated:boolean}>('session'),
  login: (username: string,password: string) => call<{authenticated:boolean}>('login',{username,password}),
  logout: () => call<{authenticated:boolean}>('logout',{}),
  publicData: () => call<{barbers: Barber[],services:Service[],settings:BarbershopSettings|null}>('public'),
  hours: (barber_id:string) => call<{hours:WorkingHour[]}>('hours',undefined,{barber_id}),
  slots: (barber_id:string,date:string) => call<{slots: {appointment_time:string,duration_minutes:number}[]}>('slots',undefined,{barber_id,date}),
  book: (payload:{barber_id:string,service_id:string,appointment_date:string,appointment_time:string}) => call<{id:string}>('book',payload),
  bookingStatus: (id:string) => call<Pick<Appointment,'id'|'status'|'appointment_date'|'appointment_time'|'duration_minutes'>>('booking-status',{id}),
  addAppointment: (appointment_date:string,appointment_time:string,duration_minutes:number,weeks:number) => call<{ids:string[]}>('appointment-add',{appointment_date,appointment_time,duration_minutes,weeks}),
  moveAppointment: (id:string,appointment_date:string,new_date:string,new_time:string) => call<{ok:boolean}>('appointment-move',{id,appointment_date,new_date,new_time}),
  gallery: () => call<{photos:{id:string,caption:string}[]}>('gallery'),
  uploadPhoto: (image:string,caption:string,authorized:boolean) => call<{id:string}>('gallery-upload',{image,caption,authorized}),
  deletePhoto: (id:string) => call<{ok:boolean}>('gallery-delete',{id}),
  appointments: (status?:AppointmentStatus) => call<{appointments:Appointment[]}>('appointments',undefined,status?{status}:undefined),
  setAppointmentStatus: (id:string,appointment_date:string,status:AppointmentStatus) => call<{ok:boolean}>('appointment-status',{id,appointment_date,status}),
  deleteAppointment: (id:string,appointment_date:string) => call<{ok:boolean}>('appointment-delete',{id,appointment_date}),
  barbers: () => call<{barbers:Barber[]}>('barbers'),
  saveBarber: (barber:Partial<Barber>&{name:string,hours:WorkingHour[]}) => call<{barber:Barber}>('barber-save',barber),
  services: () => call<{services:Service[]}>('services'),
  saveService: (service:Partial<Service>&{name:string,price:number|null,duration_minutes:number|null}) => call<{service:Service}>('service-save',service),
  deleteService: (id:string) => call<{ok:boolean}>('service-delete',{id}),
  settings: () => call<{settings:BarbershopSettings}>('settings'),
  saveSettings: (settings:BarbershopSettings) => call<{settings:BarbershopSettings}>('settings-save',settings),
};
