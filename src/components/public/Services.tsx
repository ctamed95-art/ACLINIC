import { Clock, Check } from 'lucide-react';
import type { Service } from '@/types';
import { formatPrice } from '@/lib/utils';

interface ServicesProps {
  services: Service[];
  onBookService: (serviceId: string) => void;
}

export function Services({ services, onBookService }: ServicesProps) {
  return (
    <section id="services" className="py-24 bg-neutral-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="text-sky-500 text-sm font-semibold tracking-widest uppercase">
            Tratamientos faciales
          </span>
          <h2 className="mt-3 text-4xl sm:text-5xl font-black text-white tracking-tight">
            Cuidado estético personalizado
          </h2>
          <p className="mt-4 text-neutral-400 max-w-2xl mx-auto">
            Consulta los tratamientos y precios. La indicación se confirma con la profesional.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service, idx) => (
            <div
              key={service.id}
              className="group relative rounded-2xl bg-gradient-to-b from-neutral-900 to-neutral-900/50 border border-neutral-800 p-7 hover:border-sky-500/30 transition-all duration-300 hover:translate-y-[-4px] animate-[fadeIn_0.5s_ease-out_both]"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
                <h3 className="text-xl font-bold text-white">{service.name}</h3>
                <span className="text-xl font-black text-sky-400 whitespace-nowrap">
                  {formatPrice(service.price,service.price_max)}
                </span>
              </div>

              {service.description && (
                <p className="text-sm text-neutral-400 leading-relaxed mb-5">
                  {service.description}
                </p>
              )}

              <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6">
                <Clock className="w-4 h-4 text-sky-500" />
                <span>{service.duration_minutes ? `${service.duration_minutes} min` : 'Duración por confirmar'}</span>
              </div>

              <button
                onClick={() => onBookService(service.id)}
                className="w-full py-3 rounded-xl bg-neutral-800 group-hover:bg-gradient-to-r group-hover:from-sky-400 group-hover:to-sky-600 text-neutral-300 group-hover:text-neutral-900 font-semibold text-sm transition-all flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                Solicitar cita
              </button>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
}
