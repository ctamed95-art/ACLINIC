import { MessageCircle } from 'lucide-react';
import type { BarbershopSettings } from '@/types';

interface FloatingWhatsAppProps {
  settings: BarbershopSettings | null;
}

export function FloatingWhatsApp({ settings }: FloatingWhatsAppProps) {
  if (!settings?.whatsapp_number) return null;

  const waUrl = `https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(
    '¡Hola! Quisiera información sobre ACLINIC.'
  )}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacta con ACLINIC por WhatsApp"
      className="fixed z-40 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-emerald-600 shadow-lg shadow-emerald-600/30 transition-all hover:scale-105 hover:bg-emerald-500 active:scale-95 group"
      style={{
        bottom: 'max(1rem, env(safe-area-inset-bottom))',
        right: 'max(1rem, env(safe-area-inset-right, 0px))',
      }}
    >
      <MessageCircle aria-hidden="true" className="h-6 w-6 text-white sm:h-7 sm:w-7" />
      <span className="pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        Contáctanos
      </span>
    </a>
  );
}
