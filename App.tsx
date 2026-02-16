
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Trip, ViewState } from './types';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { TripDataView } from './components/TripDataView';
import { ItineraryView } from './components/ItineraryView';
import { PackingView } from './components/PackingView';
import { TodoView } from './components/TodoView';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ConfirmDialog } from './components/ConfirmDialog';
import { generateDestinationImage } from './services/geminiService';

const App: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>('HOME');
  const [isGlobalLoading, setIsGlobalLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Organizando tu viaje");
  
  // Confirmation state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, title: '', message: '', onConfirm: () => {} });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('voya_trips');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setTrips(parsed);
      }
    } catch (e) {
      console.error("Error al cargar datos de Voyages:", e);
    }
  }, []);

  useEffect(() => {
    if (trips.length >= 0) {
      try {
        localStorage.setItem('voya_trips', JSON.stringify(trips));
      } catch (e) {
        console.warn("Espacio insuficiente para guardar en Voyages.");
      }
    }
  }, [trips]);

  const activeTrip = useMemo(() => trips.find(t => t.id === activeTripId), [trips, activeTripId]);

  const handleSetView = useCallback((newView: ViewState) => {
    if (newView === view) return;
    setIsGlobalLoading(true);
    setLoadingMessage("Explorando sección...");
    setTimeout(() => {
      setView(newView);
      setIsGlobalLoading(false);
    }, 300);
  }, [view]);

  const handleAddTrip = useCallback(async (destination: string, start: string, end: string) => {
    setLoadingMessage("Preparando tu ruta...");
    setIsGlobalLoading(true);
    try {
      const aiImg = await generateDestinationImage(destination);
      const newTrip: Trip = {
        id: Math.random().toString(36).substr(2, 9),
        destination,
        startDate: start,
        endDate: end,
        headerImage: aiImg || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200',
        createdAt: Date.now(),
        documents: [],
        itinerary: [],
        suitcases: [],
        todoList: []
      };
      setTrips(prev => [...prev, newTrip]);
      setActiveTripId(newTrip.id);
      setView('TRIP_DATA');
    } catch (error) {
      alert("No pudimos crear el viaje en Voyages.");
    } finally {
      setIsGlobalLoading(false);
    }
  }, []);

  const handleUpdateTrip = useCallback((updatedTrip: Trip) => {
    setTrips(prev => prev.map(t => t.id === updatedTrip.id ? updatedTrip : t));
  }, []);

  const handleDeleteTrip = useCallback((id: string) => {
    setConfirmState({
      isOpen: true,
      title: "¿Eliminar viaje?",
      message: "Esta acción borrará permanentemente todos los itinerarios, documentos y maletas de este viaje.",
      onConfirm: () => {
        setTrips(prev => prev.filter(t => t.id !== id));
        setConfirmState(p => ({ ...p, isOpen: false }));
      }
    });
  }, []);

  const handleResetApp = useCallback(() => {
    setConfirmState({
      isOpen: true,
      title: "¿Reiniciar Voyages?",
      message: "Se borrarán todos los viajes y datos guardados. Esta acción no se puede deshacer.",
      onConfirm: () => {
        localStorage.removeItem('voya_trips');
        window.location.reload();
      }
    });
  }, []);

  const selectTrip = useCallback((trip: Trip) => {
    setActiveTripId(trip.id);
    setView('TRIP_DATA');
  }, []);

  const goBack = useCallback(() => {
    setActiveTripId(null);
    setView('HOME');
  }, []);

  const formatDateRange = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' };
    const yearOptions: Intl.DateTimeFormatOptions = { ...options, year: 'numeric' };
    
    return `${s.toLocaleDateString('es-ES', options)} — ${e.toLocaleDateString('es-ES', yearOptions)}`;
  };

  const renderContent = () => {
    if (view === 'HOME' || !activeTrip) {
      return (
        <HomeView 
          trips={trips} 
          onAddTrip={handleAddTrip} 
          onSelectTrip={selectTrip} 
          onDeleteTrip={handleDeleteTrip}
          onReset={handleResetApp} 
        />
      );
    }

    return (
      <div className="flex flex-col h-screen overflow-hidden animate-ios">
        <header className="relative h-44 w-full shrink-0 overflow-hidden">
          <img 
            src={activeTrip.headerImage} 
            className="absolute inset-0 w-full h-full object-cover" 
            alt="header"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#f0f2f5] via-black/5 to-transparent" />
          <button onClick={goBack} className="absolute top-10 left-6 w-10 h-10 rounded-full glass flex items-center justify-center text-white shadow-2xl ios-btn-active z-20">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m15 18-6-6 6-6"/></svg>
          </button>
          <div className="absolute bottom-8 left-8 right-8 z-10">
            <h2 className="font-black text-gray-900 text-3xl tracking-tighter uppercase truncate drop-shadow-sm leading-tight mb-1">{activeTrip.destination}</h2>
            <div className="flex">
              <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest bg-white/90 px-3 py-1 rounded-full shadow-sm backdrop-blur-md border border-white/50">
                {formatDateRange(activeTrip.startDate, activeTrip.endDate)}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto no-scrollbar -mt-4 relative z-10 bg-[#f0f2f5] rounded-t-[2.5rem]">
          <div className="pb-32">
            {view === 'TRIP_DATA' && <TripDataView trip={activeTrip} onUpdate={handleUpdateTrip} />}
            {view === 'ITINERARY' && <ItineraryView trip={activeTrip} onUpdate={handleUpdateTrip} setLoading={setIsGlobalLoading} />}
            {view === 'PACKING' && <PackingView trip={activeTrip} onUpdate={handleUpdateTrip} />}
            {view === 'TODO' && <TodoView trip={activeTrip} onUpdate={handleUpdateTrip} setLoading={setIsGlobalLoading} />}
          </div>
        </main>
      </div>
    );
  };

  return (
    <div className="max-w-md mx-auto min-h-screen relative overflow-hidden bg-[#f0f2f5]">
      <LoadingOverlay isVisible={isGlobalLoading} message={loadingMessage} />
      <ConfirmDialog 
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(p => ({ ...p, isOpen: false }))}
      />
      {renderContent()}
      <BottomNav currentView={view} setView={handleSetView} hasActiveTrip={!!activeTrip} />
    </div>
  );
};

export default App;
