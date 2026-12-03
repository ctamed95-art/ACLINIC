import { useEffect, useState } from 'react';
import { appApi } from '@/lib/api';
import type { Barber, Service, BarbershopSettings } from '@/types';

export function usePublicData() {
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<BarbershopSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,setError] = useState<string | null>(null);
  useEffect(() => {
    let active=true;
    appApi.publicData().then(({barbers,services,settings})=>{
      if(active){setBarbers(barbers);setServices(services);setSettings(settings);}
    }).catch((err)=>{if(active)setError(err instanceof Error?err.message:'Error de conexión.');})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  }, []);
  return {barbers,services,settings,loading,error};
}
