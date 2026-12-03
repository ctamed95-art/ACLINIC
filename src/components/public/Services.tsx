import { Clock, Check } from 'lucide-react';
import type { Service } from '@/types';
import { formatPrice } from '@/lib/utils';

interface ServicesProps {
  services: Service[];
  onBookService: (serviceId: string) => void;
}

export function Services({ services, onBookService }: ServicesProps) {
  return (
    <section id="services" className="clinic-section clinic-services" aria-labelledby="services-title">
      <div className="clinic-services-heading">
        <span className="tracking-widest text-xs">TRATAMIENTOS FACIALES</span>
        <h2 id="services-title">Cuidado estético personalizado</h2>
        <p className="clinic-muted">Consulta los tratamientos y precios. La indicación se confirma con la profesional.</p>
      </div>
      <div className="clinic-service-grid">
        {services.map(service => (
          <article key={service.id} className="clinic-card clinic-service-card">
            <div className="clinic-service-copy">
              <h3>{service.name}</h3>
              {service.description && <p className="clinic-muted">{service.description}</p>}
            </div>
            <div className="clinic-service-footer">
              <div className="clinic-service-duration clinic-muted">
                <Clock size={16} aria-hidden="true" />
                <span>{service.duration_minutes ? `${service.duration_minutes} min` : 'Duración por confirmar'}</span>
              </div>
              <div className="clinic-service-price">
                <span className="clinic-label">Precio</span>
                <strong>{formatPrice(service.price, service.price_max)}</strong>
              </div>
              <button type="button" onClick={() => onBookService(service.id)} className="clinic-button clinic-service-cta">
                <Check size={17} aria-hidden="true" /> Solicitar cita
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
