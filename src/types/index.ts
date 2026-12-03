export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'denied';

export interface Barber {
  id: string;
  name: string;
  bio: string | null;
  avatar_color: string;
  is_active: boolean;
  created_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number | null;
  price_max: number | null;
  duration_minutes: number | null;
  is_active: boolean;
  created_at: string;
}

export interface Appointment {
  id: string;
  barber_id: string;
  service_id: null;
  duration_minutes: number;
  source: string;
  appointment_date: string;
  appointment_time: string;
  status: AppointmentStatus;
  created_at: string;
  updated_at: string;
}

export interface WorkingHour {
  id: string;
  barber_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  second_start: string;
  second_end: string;
  is_working: boolean;
}

export interface BarbershopSettings {
  id: string;
  shop_name: string;
  phone: string | null;
  whatsapp_number: string | null;
  address: string | null;
  opening_hours_text: string | null;
  instagram: string | null;
  primary_color: string;
}
