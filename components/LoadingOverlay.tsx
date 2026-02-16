
import React from 'react';
import { Icons } from '../constants';

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ isVisible, message = "Preparando viaje" }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white/40 backdrop-blur-2xl animate-ios">
      <div className="relative w-40 h-40 flex items-center justify-center">
        {/* Orbital Path */}
        <div className="absolute inset-0 border-[1px] border-blue-500/20 rounded-full"></div>
        
        {/* Plane Animation */}
        <div className="absolute inset-0 animate-[spin_3s_linear_infinite]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600 drop-shadow-[0_0_15px_rgba(37,99,235,0.5)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="rotate-90">
              <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>
            </svg>
          </div>
        </div>

        {/* Central Logo */}
        <div className="relative z-10 animate-pulse">
          <Icons.Logo className="w-16 h-16" />
        </div>
      </div>

      <div className="mt-8 text-center">
        <h3 className="text-xl font-black text-gray-900 tracking-tight uppercase">{message}</h3>
        <div className="flex gap-1 justify-center mt-2">
          <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
          <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-bounce"></div>
        </div>
      </div>
    </div>
  );
};
