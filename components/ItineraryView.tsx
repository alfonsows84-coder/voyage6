
import React, { useState, useEffect, useCallback, memo } from 'react';
import { Trip, ItineraryDay, Activity } from '../types';
import { Icons } from '../constants';
import { suggestItinerary, parseItineraryFromText, getItineraryGrounding, generateActivityImage } from '../services/geminiService';
import { ConfirmDialog } from './ConfirmDialog';

interface ItineraryViewProps {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
  setLoading: (loading: boolean) => void;
}

const ActivityItem = memo(({ 
  act, 
  timeIdx, 
  onRemove 
}: { 
  act: Activity; 
  timeIdx: number; 
  onRemove?: (id: string) => void 
}) => (
  <div className="relative pl-8 animate-ios mb-4" style={{ animationDelay: `${timeIdx * 0.05}s` }}>
    <div className={`absolute left-0 top-6 w-[28px] h-[28px] rounded-lg flex items-center justify-center border-[3px] border-[#f0f2f5] z-10 ${timeIdx === 0 ? 'bg-blue-600 text-white' : 'bg-white text-blue-600'}`}>
      <span className="text-[7px] font-black">{act.time.split(':')[0]}</span>
    </div>
    <div className="glass p-3 rounded-2xl border-white/60 ios-shadow bg-white/70 flex gap-3 items-center group">
      <div className="flex-1 min-w-0">
        <span className="text-[8px] font-black text-blue-600/50 uppercase tracking-widest block mb-0.5">{act.time}</span>
        <h5 className="font-black text-gray-800 text-sm leading-tight truncate">{act.title}</h5>
        {act.location && <span className="text-[8px] font-bold text-gray-400 uppercase truncate block mb-2">{act.location}</span>}
        
        {act.mapUrl && (
          <a 
            href={act.mapUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 px-3 py-1.5 rounded-xl text-[8px] font-black uppercase tracking-widest no-print hover:bg-blue-100 transition-colors"
          >
            <Icons.Map className="w-3 h-3" /> Ver Mapa
          </a>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className="w-14 h-14 rounded-xl bg-gray-100 flex-shrink-0 overflow-hidden border border-white shadow-sm">
          {act.imageUrl ? <img src={act.imageUrl} className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full flex items-center justify-center opacity-10"><Icons.Logo className="w-5 h-5" /></div>}
        </div>
        {onRemove && (
          <button 
            onClick={() => onRemove(act.id)}
            className="w-8 h-8 rounded-full bg-red-50 text-red-400 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity no-print"
          >
            <Icons.Trash />
          </button>
        )}
      </div>
    </div>
  </div>
));

export const ItineraryView: React.FC<ItineraryViewProps> = memo(({ trip, onUpdate, setLoading }) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [importText, setImportText] = useState('');
  const [manualActivity, setManualActivity] = useState({ title: '', time: '', location: '' });
  
  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currentDay = trip.itinerary?.[selectedDayIndex];

  useEffect(() => {
    if (currentDay && !isProcessing) {
      processResources(currentDay);
    }
  }, [selectedDayIndex, trip.itinerary?.length]);

  const processResources = async (day: ItineraryDay) => {
    const missingImgs = day.activities.filter(a => !a.imageUrl);
    const missingMaps = day.activities.filter(a => !a.mapUrl && a.title);
    
    if (missingImgs.length === 0 && missingMaps.length === 0) return;

    setIsProcessing(true);
    let updatedActivities = [...day.activities];
    let hasChanged = false;

    // Procesar imágenes
    for (const act of missingImgs.slice(0, 2)) {
      const img = await generateActivityImage(trip.destination, act.title);
      if (img) {
        const idx = updatedActivities.findIndex(a => a.id === act.id);
        if (idx !== -1) {
          updatedActivities[idx] = { ...updatedActivities[idx], imageUrl: img };
          hasChanged = true;
        }
      }
    }

    // Procesar mapas
    if (missingMaps.length > 0) {
      const titles = missingMaps.map(m => m.title);
      const groundings = await getItineraryGrounding(trip.destination, titles);
      
      for (const ground of groundings) {
        const idx = updatedActivities.findIndex(a => a.title.toLowerCase().includes(ground.title.toLowerCase()) || ground.title.toLowerCase().includes(a.title.toLowerCase()));
        if (idx !== -1 && !updatedActivities[idx].mapUrl) {
          updatedActivities[idx] = { ...updatedActivities[idx], mapUrl: ground.uri };
          hasChanged = true;
        }
      }
    }

    if (hasChanged) {
      const newItinerary = trip.itinerary.map(d => d.day === day.day ? { ...d, activities: updatedActivities } : d);
      onUpdate({ ...trip, itinerary: newItinerary });
    }
    setIsProcessing(false);
  };

  const handleGenerateAI = async () => {
    setLoading(true);
    try {
      const start = new Date(trip.startDate);
      const end = new Date(trip.endDate);
      const days = Math.min(Math.ceil((end.getTime() - start.getTime()) / (86400000)) + 1, 10);
      const suggested = await suggestItinerary(trip.destination, days);
      onUpdate({ ...trip, itinerary: suggested });
      setShowEditor(false);
    } catch (e) {
      alert("No pudimos conectar con Voyages IA.");
    } finally {
      setLoading(false);
    }
  };

  const handleImportText = async () => {
    if (!importText.trim()) return;
    setLoading(true);
    try {
      const parsed = await parseItineraryFromText(trip.destination, importText);
      onUpdate({ ...trip, itinerary: parsed });
      setImportText('');
      setShowEditor(false);
    } catch (e) {
      alert("Error al procesar el texto.");
    } finally {
      setLoading(false);
    }
  };

  const handleAddManual = () => {
    if (!manualActivity.title || !manualActivity.time) return;
    
    const newActivity: Activity = {
      id: Math.random().toString(36).substr(2, 9),
      title: manualActivity.title,
      time: manualActivity.time,
      location: manualActivity.location,
    };

    let newItinerary = [...(trip.itinerary || [])];
    
    if (newItinerary.length === 0) {
      newItinerary = [{ day: 1, date: trip.startDate, activities: [newActivity] }];
    } else {
      newItinerary[selectedDayIndex].activities = [...newItinerary[selectedDayIndex].activities, newActivity].sort((a,b) => a.time.localeCompare(b.time));
    }

    onUpdate({ ...trip, itinerary: newItinerary });
    setManualActivity({ title: '', time: '', location: '' });
  };

  const confirmRemoveActivity = (id: string) => {
    setConfirmDeleteId(id);
  };

  const handleRemoveActivity = () => {
    if (confirmDeleteId) {
      const newItinerary = trip.itinerary.map((day, idx) => {
        if (idx === selectedDayIndex) {
          return { ...day, activities: day.activities.filter(a => a.id !== confirmDeleteId) };
        }
        return day;
      });
      onUpdate({ ...trip, itinerary: newItinerary });
      setConfirmDeleteId(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="animate-ios">
      <ConfirmDialog 
        isOpen={!!confirmDeleteId}
        title="¿Eliminar actividad?"
        message="Esta actividad será borrada de tu itinerario permanentemente."
        onConfirm={handleRemoveActivity}
        onCancel={() => setConfirmDeleteId(null)}
      />

      {/* Botones Flotantes */}
      <div className="fixed bottom-28 right-6 flex flex-col gap-3 z-40 no-print">
        <button 
          onClick={handlePrint}
          className="w-14 h-14 bg-white text-gray-900 rounded-2xl flex items-center justify-center shadow-2xl ios-btn-active border border-gray-100"
          title="Exportar Itinerario"
        >
          <Icons.PDF className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setShowEditor(!showEditor)}
          className="w-14 h-14 bg-gray-900 text-white rounded-2xl flex items-center justify-center shadow-2xl ios-btn-active"
        >
          {showEditor ? <Icons.Plus className="rotate-45" /> : <Icons.Edit />}
        </button>
      </div>

      {/* PANEL DE IMPRESIÓN (Sólo visible al imprimir) */}
      <div className="print-only p-10 bg-white min-h-screen">
        <header className="mb-12 border-b-2 border-gray-900 pb-8 flex justify-between items-end">
          <div>
            <h1 className="text-5xl font-black text-gray-900 uppercase tracking-tighter mb-2">Voyages</h1>
            <p className="text-xl font-bold text-blue-600 uppercase tracking-widest">{trip.destination}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Guía de Viaje Oficial</p>
            <p className="text-sm font-bold text-gray-900">{new Date(trip.startDate).toLocaleDateString()} — {new Date(trip.endDate).toLocaleDateString()}</p>
          </div>
        </header>
        
        {trip.itinerary.map((day) => (
          <div key={day.day} className="mb-12 break-inside-avoid">
            <h2 className="text-2xl font-black text-white bg-gray-900 px-6 py-3 rounded-xl inline-block mb-8">Día {day.day}</h2>
            <div className="space-y-6">
              {day.activities.map((act) => (
                <div key={act.id} className="flex gap-6 border-b border-gray-100 pb-6">
                  <div className="text-lg font-black text-blue-600 w-20 shrink-0">{act.time}</div>
                  <div className="flex-1">
                    <h3 className="text-xl font-black text-gray-900 mb-1">{act.title}</h3>
                    {act.location && <p className="text-sm font-bold text-gray-500 uppercase mb-2">{act.location}</p>}
                    {act.notes && <p className="text-sm text-gray-600 italic">{act.notes}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Panel de Edición/Importación (no-print) */}
      {showEditor && (
        <div className="px-6 mb-8 space-y-4 animate-ios no-print">
          <div className="glass p-6 rounded-[2.5rem] border-blue-100/50 ios-shadow">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-4">Gestión de Ruta</h4>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-[9px] font-black text-gray-400 uppercase ml-2">Importar notas o correos</p>
                <textarea 
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Pega aquí tu itinerario en bruto..."
                  className="w-full bg-white/50 border-0 rounded-2xl p-4 text-xs font-medium focus:outline-none ring-1 ring-gray-100 min-h-[100px]"
                />
                <button 
                  onClick={handleImportText}
                  disabled={!importText.trim()}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-black text-[9px] uppercase shadow-lg disabled:opacity-30 transition-all"
                >
                  Organizar con Voyages IA
                </button>
              </div>

              <div className="h-px bg-gray-100 my-4" />

              <div className="space-y-3">
                <p className="text-[9px] font-black text-gray-400 uppercase ml-2">Añadir parada manual</p>
                <div className="grid grid-cols-2 gap-2">
                  <input 
                    type="time" 
                    value={manualActivity.time}
                    onChange={(e) => setManualActivity({...manualActivity, time: e.target.value})}
                    className="bg-white/50 rounded-xl p-3 text-xs font-bold ring-1 ring-gray-100"
                  />
                  <input 
                    type="text" 
                    placeholder="Título"
                    value={manualActivity.title}
                    onChange={(e) => setManualActivity({...manualActivity, title: e.target.value})}
                    className="bg-white/50 rounded-xl p-3 text-xs font-bold ring-1 ring-gray-100"
                  />
                </div>
                <input 
                  type="text" 
                  placeholder="Lugar (opcional)"
                  value={manualActivity.location}
                  onChange={(e) => setManualActivity({...manualActivity, location: e.target.value})}
                  className="w-full bg-white/50 rounded-xl p-3 text-xs font-bold ring-1 ring-gray-100"
                />
                <button 
                  onClick={handleAddManual}
                  className="w-full bg-gray-900 text-white py-3 rounded-xl font-black text-[9px] uppercase shadow-lg"
                >
                  Añadir al día actual
                </button>
              </div>

              {!trip.itinerary?.length && (
                <button 
                  onClick={handleGenerateAI}
                  className="w-full bg-blue-50 text-blue-600 py-3 rounded-xl font-black text-[9px] uppercase border border-blue-100"
                >
                  Generación IA Completa
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {trip.itinerary?.length > 0 ? (
        <div className="no-print">
          <div className="sticky top-0 z-20 px-6 py-4 bg-[#f0f2f5]/80 backdrop-blur-md">
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {trip.itinerary.map((day, idx) => (
                <button 
                  key={idx} 
                  onClick={() => setSelectedDayIndex(idx)} 
                  className={`px-5 py-2.5 rounded-xl font-black text-[9px] uppercase transition-all flex-shrink-0 ${selectedDayIndex === idx ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-gray-400'}`}
                >
                  Día {day.day}
                </button>
              ))}
            </div>
          </div>
          <div className="px-6 space-y-4 pb-20">
            {currentDay?.activities.length === 0 ? (
              <div className="text-center py-12 glass rounded-3xl opacity-40">
                <p className="text-[9px] font-black uppercase">Día vacío</p>
              </div>
            ) : (
              currentDay?.activities.map((act, i) => (
                <ActivityItem 
                  key={`${act.id}-${i}`} 
                  act={act} 
                  timeIdx={i} 
                  onRemove={confirmRemoveActivity}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        !showEditor && (
          <div className="p-8 text-center animate-ios no-print">
            <div className="glass rounded-[3rem] p-12 border-dashed flex flex-col items-center">
              <Icons.Itinerary />
              <p className="text-gray-400 text-xs font-black uppercase mt-6 mb-8">Crea tu plan de ruta</p>
              <div className="w-full space-y-3">
                <button onClick={() => setShowEditor(true)} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-[10px] uppercase shadow-xl">Importar Texto o Manual</button>
                <button onClick={handleGenerateAI} className="w-full bg-white text-blue-600 border border-blue-50 py-4 rounded-2xl font-black text-[10px] uppercase shadow-sm">Generar con Voyages IA</button>
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
});
