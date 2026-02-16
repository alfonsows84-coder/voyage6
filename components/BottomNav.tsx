
import React from 'react';
import { ViewState } from '../types';
import { Icons } from '../constants';

interface BottomNavProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
  hasActiveTrip: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentView, setView, hasActiveTrip }) => {
  if (!hasActiveTrip) return null;

  const navItems: { view: ViewState; icon: React.ReactNode; label: string }[] = [
    { view: 'TRIP_DATA', icon: <Icons.Files />, label: 'Datos y Documentos' },
    { view: 'ITINERARY', icon: <Icons.Itinerary />, label: 'Itinerario' },
    { view: 'PACKING', icon: <Icons.Suitcase />, label: 'Equipaje' },
    { view: 'TODO', icon: <Icons.Checklist />, label: 'Checklist' },
  ];

  return (
    <div className="fixed bottom-6 left-4 right-4 z-50 pointer-events-none">
      <nav className="glass ios-shadow rounded-[2.2rem] px-2 py-4 flex justify-around items-center pointer-events-auto border-white/50">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => setView(item.view)}
            className={`flex flex-col items-center gap-1.5 transition-all duration-500 relative flex-1 ${
              currentView === item.view ? 'text-blue-600 scale-105' : 'text-gray-400 hover:text-gray-500'
            }`}
          >
            <div className={`transition-transform duration-500 ${currentView === item.view ? 'drop-shadow-[0_0_12px_rgba(37,99,235,0.4)]' : ''}`}>
              {item.icon}
            </div>
            <span className={`text-[8px] font-black uppercase tracking-tight text-center px-1 transition-opacity duration-300 ${currentView === item.view ? 'opacity-100' : 'opacity-50'}`}>
              {item.label}
            </span>
            {currentView === item.view && (
              <div className="absolute -bottom-1 w-1 h-1 bg-blue-600 rounded-full animate-pulse shadow-[0_0_8px_rgba(37,99,235,1)]" />
            )}
          </button>
        ))}
      </nav>
    </div>
  );
};
