import { useEffect, useState, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, ScissorsLineDashed } from 'lucide-react';
import { appApi } from '@/lib/api';
import type { Service } from '@/types';
import { formatPrice } from '@/lib/utils';

export function ServicesPanel() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Service | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try{const {services}=await appApi.services();setServices(services);}
    catch(err){window.alert(err instanceof Error?err.message:'Error al cargar servicios.');}
    finally{setLoading(false);}
  }, []);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(s: Service) {
    try{await appApi.saveService({...s,is_active:!s.is_active});await load();}
    catch(err){window.alert(err instanceof Error?err.message:'Error al actualizar servicio.');}
  }

  async function remove(id: string) {
    if (!confirm('¿Eliminar este servicio?')) return;
    try{await appApi.deleteService(id);await load();}
    catch(err){window.alert(err instanceof Error?err.message:'Error al eliminar servicio.');}
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Servicios</h1>
          <p className="text-sm text-neutral-400 mt-1">Gestiona los tratamientos y precios</p>
        </div>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-neutral-900 font-semibold text-sm transition-all hover:shadow-lg hover:shadow-sky-500/30"
        >
          <Plus className="w-4 h-4" /> Nuevo servicio
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 text-sky-500 animate-spin" />
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl bg-neutral-900 border border-neutral-800 p-12 text-center">
          <ScissorsLineDashed className="w-10 h-10 text-neutral-700 mx-auto mb-3" />
          <p className="text-sm text-neutral-500">No hay servicios registrados.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services.map((s) => (
            <div key={s.id} className="rounded-xl bg-neutral-900 border border-neutral-800 p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="text-base font-bold text-white">{s.name}</h3>
                  {s.description && <p className="text-xs text-neutral-500 mt-1">{s.description}</p>}
                </div>
                <span className="text-lg font-black text-sky-400">{formatPrice(s.price,s.price_max)}</span>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-neutral-800">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-neutral-500">{s.duration_minutes===null?'Por confirmar':s.duration_minutes+' min'}</span>
                  <button
                    onClick={() => toggleActive(s)}
                    className={`text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${
                      s.is_active
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-neutral-800 text-neutral-500'
                    }`}
                  >
                    {s.is_active ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => { setEditing(s); setShowForm(true); }}
                    aria-label="Editar servicio" className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 flex items-center justify-center transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => remove(s.id)}
                    aria-label="Eliminar servicio" className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 flex items-center justify-center transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <ServiceForm
          service={editing}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); load(); }}
        />
      )}
    </div>
  );
}

function ServiceForm({ service, onClose, onSaved }: { service: Service | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(service?.name ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [price, setPrice] = useState(service?.price!=null ? String(service.price / 100) : '');
  const [maxPrice,setMaxPrice]=useState(service?.price_max!=null&&service.price_max!==service.price?String(service.price_max/100):'');
  const [duration, setDuration] = useState(service?.duration_minutes!=null?String(service.duration_minutes):'');
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name,
      description: description || null,
      price: price===''?null:Math.round(Number(price)*100),
      price_max: maxPrice===''?(price===''?null:Math.round(Number(price)*100)):Math.round(Number(maxPrice)*100),
      duration_minutes: duration===''?null:parseInt(duration),
      is_active: service?.is_active ?? true,
    };
    try {
      await appApi.saveService({...payload,...(service?{id:service.id}:{})});
      onSaved();
    } catch(err) {window.alert(err instanceof Error?err.message:'Error al guardar servicio.');}
    finally {setSaving(false);}
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <form onSubmit={save} className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-neutral-900 border border-neutral-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-white">{service ? 'Editar' : 'Nuevo'} Servicio</h2>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Nombre</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none" />
          </div>
          <div>
            <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Descripción</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2}
              className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none resize-none" />
          </div>
          <div><label className="block text-sm mb-1">Precio máximo (Bs), si corresponde</label><input className="clinic-input" type="number" min="0" step="0.01" value={maxPrice} onChange={e=>setMaxPrice(e.target.value)}/></div><div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Precio mínimo (Bs)</label>
              <input type="number" step="0.01" value={price} min="0" onChange={(e) => setPrice(e.target.value)} placeholder="A consultar"
                className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none" />
            </div>
            <div>
              <label className="text-sm font-medium text-neutral-300 mb-1.5 block">Duración (min)</label>
              <input type="number" min="5" max="240" step="5" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Por confirmar"
                className="w-full px-4 py-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-white text-sm focus:border-sky-500 focus:outline-none" />
            </div>
          </div>
        </div>
        <button type="submit" disabled={saving}
          className="w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-sky-400 to-sky-600 text-neutral-900 font-bold text-sm transition-all hover:shadow-lg hover:shadow-sky-500/30 disabled:opacity-50 flex items-center justify-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Guardar'}
        </button>
      </form>
    </div>
  );
}
