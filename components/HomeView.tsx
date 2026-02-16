
import React, { useState } from 'react';
import { Trip } from '../types';
import { Icons } from '../constants';

interface HomeViewProps {
  trips: Trip[];
  onAddTrip: (destination: string, start: string, end: string) => void;
  onSelectTrip: (trip: Trip) => void;
  onDeleteTrip: (id: string) => void;
  onReset: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ trips, onAddTrip, onSelectTrip, onDeleteTrip, onReset }) => {
  const [showForm, setShowForm] = useState(false);
  const [dest, setDest] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dest && start && end) {
      onAddTrip(dest, start, end);
      setShowForm(false);
      setDest(''); setStart(''); setEnd('');
    }
  };

  return (
    <div className="pb-32 px-6 pt-12 animate-ios">
      <header className="mb-10 flex flex-col items-center text-center">
        <Icons.Logo className="mb-4 w-20 h-20" />
        <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 mb-1">Voyages</h1>
        <p className="text-gray-400 font-medium text-sm uppercase tracking-[0.2em]">Gestión Inteligente de Viajes</p>
      </header>

      {!showForm ? (
        <div className="space-y-6">
          <div className="flex justify-between items-end mb-2 px-2">
            <h2 className="text-xl font-bold text-gray-800">Tus Rutas</h2>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">{trips.length} viajes</span>
          </div>

          <button 
            onClick={() => setShowForm(true)}
            className="w-full glass ios-shadow rounded-[2.5rem] p-8 flex flex-col items-center justify-center gap-3 transition-all ios-btn-active group overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-blue-600/5 group-hover:bg-blue-600/10 transition-colors" />
            <div className="w-14 h-14 bg-blue-600 rounded-3xl flex items-center justify-center text-white shadow-2xl shadow-blue-200">
              <Icons.Plus />
            </div>
            <span className="font-bold text-gray-800 text-xl mt-2">Nuevo Destino</span>
          </button>

          <div className="grid gap-6 mt-8">
            {trips.length === 0 ? (
              <div className="text-center py-20 opacity-30">
                <p className="font-medium">El mundo te espera...</p>
              </div>
            ) : (
              trips.sort((a,b) => b.createdAt - a.createdAt).map(trip => (
                <div 
                  key={trip.id}
                  onClick={() => onSelectTrip(trip)}
                  className="relative h-48 rounded-[2.5rem] overflow-hidden ios-shadow cursor-pointer ios-btn-active group"
                >
                  <img 
                    src={trip.headerImage || `https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=800&auto=format&fit=crop`} 
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                    alt={trip.destination}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                  
                  <div className="absolute bottom-6 left-6 right-6">
                    <h3 className="font-black text-white text-2xl leading-none mb-2 tracking-tighter uppercase truncate">{trip.destination}</h3>
                    <div className="flex items-center gap-3 text-blue-300 text-[10px] font-black uppercase tracking-[0.2em]">
                      <span>{new Date(trip.startDate).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}</span>
                      <span className="w-1 h-1 bg-blue-400 rounded-full" />
                      <span>{new Date(trip.endDate).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                  
                  <div className="absolute top-6 left-6 flex gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDeleteTrip(trip.id); }}
                      className="w-10 h-10 rounded-full glass flex items-center justify-center text-white hover:bg-red-500/50 transition-colors"
                    >
                      <Icons.Trash className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="absolute top-6 right-6 w-10 h-10 rounded-full glass flex items-center justify-center text-white">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
                  </div>
                </div>
              ))
            )}
          </div>

          {trips.length > 0 && (
            <div className="flex justify-center mt-12">
              <button 
                onClick={onReset}
                className="text-[8px] font-black text-gray-300 uppercase tracking-[0.3em] hover:text-red-400 transition-colors py-4"
              >
                Limpiar Datos de Voyages
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="glass ios-shadow rounded-[2.5rem] p-8 animate-ios">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-black text-gray-900">Configurar Voyages</h2>
            <button onClick={() => setShowForm(false)} className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-blue-600 ml-4">Destino del viaje</label>
              <input 
                type="text" 
                value={dest} 
                onChange={(e) => setDest(e.target.value)}
                placeholder="Ej: Roma, Italia" 
                className="w-full bg-white border border-gray-100 rounded-[1.5rem] px-6 py-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/30 transition-all shadow-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Partida</label>
                <input 
                  type="date" 
                  value={start} 
                  onChange={(e) => setStart(e.target.value)}
                  className="w-full bg-white border border-gray-100 rounded-[1.5rem] px-5 py-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all shadow-sm color-scheme-light min-h-[56px]"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-4">Regreso</label>
                <input 
                  type="date" 
                  value={end} 
                  onChange={(e) => setEnd(e.target.value)}
                  className="w-full bg-white border border-gray-100 rounded-[1.5rem] px-5 py-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all shadow-sm color-scheme-light min-h-[56px]"
                  required
                />
              </div>
            </div>
            <button 
              type="submit"
              className="w-full bg-blue-600 text-white rounded-[1.5rem] py-5 mt-4 font-extrabold text-md shadow-2xl shadow-blue-200 ios-btn-active transition-all"
            >
              Comenzar Voyages
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
