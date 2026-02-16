
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trip, Document, FlightInfo, PassengerSeat } from '../types';
import { Icons } from '../constants';
import { extractFlightInfoFromImage } from '../services/geminiService';
import { ConfirmDialog } from './ConfirmDialog';

interface TripDataViewProps {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
}

export const TripDataView: React.FC<TripDataViewProps> = ({ trip, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<'flight' | 'docs'>('flight');
  const [isScanning, setIsScanning] = useState(false);
  
  // Document state
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<Document['type']>('other');
  const [contentType, setContentType] = useState<'text' | 'file'>('text');
  const [textContent, setTextContent] = useState('');
  const [fileContent, setFileContent] = useState<{ data: string, mime: string } | null>(null);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  
  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const flightScannerRef = useRef<HTMLInputElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);

  // Flight form state
  const [flightData, setFlightData] = useState<FlightInfo>(trip.flightInfo || { 
    passengerSeats: [{ name: '', seat: '' }] 
  });

  useEffect(() => {
    if (trip.flightInfo) {
      setFlightData(trip.flightInfo);
    }
  }, [trip.flightInfo]);

  // Reset zoom when changing document
  useEffect(() => {
    setZoomScale(1);
  }, [viewingDoc]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileContent({
          data: reader.result as string,
          mime: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFlightScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsScanning(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const info = await extractFlightInfoFromImage(reader.result as string);
          const processedInfo = {
            ...info,
            passengerSeats: info.passengerSeats || [{ name: '', seat: '' }]
          };
          setFlightData(processedInfo);
          onUpdate({ ...trip, flightInfo: processedInfo });
        } catch (e) {
          alert("No se pudo extraer la información. Intenta con una imagen más clara.");
        } finally {
          setIsScanning(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const saveFlightData = () => {
    onUpdate({ ...trip, flightInfo: flightData });
    alert("Información de vuelo guardada.");
  };

  const handlePassengerCountChange = (count: number) => {
    const currentPassengers = [...(flightData.passengerSeats || [])];
    if (count > currentPassengers.length) {
      const additional = Array(count - currentPassengers.length).fill(null).map(() => ({ name: '', seat: '' }));
      setFlightData({ ...flightData, passengerSeats: [...currentPassengers, ...additional] });
    } else {
      setFlightData({ ...flightData, passengerSeats: currentPassengers.slice(0, count) });
    }
  };

  const updatePassenger = (index: number, field: keyof PassengerSeat, value: string) => {
    const updated = [...(flightData.passengerSeats || [])];
    updated[index] = { ...updated[index], [field]: value };
    setFlightData({ ...flightData, passengerSeats: updated });
  };

  const addDoc = () => {
    if (!docName) return;
    if (contentType === 'text' && !textContent) return;
    if (contentType === 'file' && !fileContent) return;

    const newDoc: Document = {
      id: Math.random().toString(36).substr(2, 9),
      name: docName,
      type: docType,
      contentType: contentType,
      content: contentType === 'text' ? textContent : fileContent!.data,
      mimeType: contentType === 'file' ? fileContent!.mime : 'text/plain'
    };

    onUpdate({ ...trip, documents: [...trip.documents, newDoc] });
    setDocName('');
    setTextContent('');
    setFileContent(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmRemoveDoc = (id: string) => {
    setConfirmDeleteId(id);
  };

  const removeDoc = () => {
    if (confirmDeleteId) {
      onUpdate({ ...trip, documents: trip.documents.filter(d => d.id !== confirmDeleteId) });
      setConfirmDeleteId(null);
    }
  };

  const handleZoom = (delta: number) => {
    setZoomScale(prev => Math.max(0.5, Math.min(4, prev + delta)));
  };

  const handleResetZoom = () => setZoomScale(1);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="pb-32 animate-ios">
      <ConfirmDialog 
        isOpen={!!confirmDeleteId}
        title="¿Eliminar documento?"
        message="Se perderá la información guardada en este archivo permanentemente."
        onConfirm={removeDoc}
        onCancel={() => setConfirmDeleteId(null)}
      />

      {/* Tab Switcher */}
      <div className="px-6 pt-4 mb-6">
        <div className="bg-gray-100/50 p-1.5 rounded-[1.8rem] flex glass">
          <button 
            onClick={() => setActiveTab('flight')}
            className={`flex-1 py-3 rounded-[1.4rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'flight' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}
          >
            Datos de Vuelo
          </button>
          <button 
            onClick={() => setActiveTab('docs')}
            className={`flex-1 py-3 rounded-[1.4rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'docs' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}
          >
            Archivador
          </button>
        </div>
      </div>

      <div className="px-6">
        {activeTab === 'flight' ? (
          <section className="space-y-6 animate-ios">
            <div className="flex justify-between items-center mb-2 px-2">
               <h3 className="text-xl font-black text-gray-900">Tu Vuelo</h3>
               <button 
                onClick={() => flightScannerRef.current?.click()}
                disabled={isScanning}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${isScanning ? 'bg-gray-100 text-gray-400' : 'bg-blue-600 text-white shadow-lg shadow-blue-100 ios-btn-active'}`}
               >
                 {isScanning ? 'Escaneando...' : <><Icons.Sparkles /> Escanear Billete</>}
                 <input type="file" ref={flightScannerRef} className="hidden" accept="image/*" onChange={handleFlightScan} />
               </button>
            </div>

            <div className="glass p-6 rounded-[2.5rem] ios-shadow border-white/60 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-blue-600 ml-4">Aerolínea</label>
                  <input 
                    type="text" 
                    placeholder="Ej: Iberia" 
                    value={flightData.airline || ''}
                    onChange={e => setFlightData({...flightData, airline: e.target.value})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-blue-600 ml-4">Nº Vuelo</label>
                  <input 
                    type="text" 
                    placeholder="Ej: IB3244" 
                    value={flightData.flightNumber || ''}
                    onChange={e => setFlightData({...flightData, flightNumber: e.target.value})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Origen (IATA)</label>
                  <input 
                    type="text" 
                    placeholder="MAD" 
                    value={flightData.originIata || ''}
                    onChange={e => setFlightData({...flightData, originIata: e.target.value.toUpperCase()})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Destino (IATA)</label>
                  <input 
                    type="text" 
                    placeholder="LHR" 
                    value={flightData.destIata || ''}
                    onChange={e => setFlightData({...flightData, destIata: e.target.value.toUpperCase()})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Fecha</label>
                <input 
                  type="date" 
                  value={flightData.departureDate || ''}
                  onChange={e => setFlightData({...flightData, departureDate: e.target.value})}
                  className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all color-scheme-light min-h-[48px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Salida</label>
                  <input 
                    type="time" 
                    value={flightData.departureTime || ''}
                    onChange={e => setFlightData({...flightData, departureTime: e.target.value})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all min-h-[48px]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Puerta Embarque</label>
                  <input 
                    type="text" 
                    placeholder="G12" 
                    value={flightData.gate || ''}
                    onChange={e => setFlightData({...flightData, gate: e.target.value})}
                    className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
              </div>

              <div className="h-px bg-gray-100/50 my-4" />

              {/* PASAJEROS Y ASIENTOS */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase tracking-widest text-blue-600 ml-4">Pasajeros</label>
                  <div className="flex items-center gap-3 bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                    <button 
                      onClick={() => handlePassengerCountChange(Math.max(1, (flightData.passengerSeats?.length || 1) - 1))}
                      className="text-blue-600 font-bold w-6 h-6 flex items-center justify-center hover:bg-white rounded-full transition-all"
                    >
                      -
                    </button>
                    <span className="text-[10px] font-black text-gray-800 w-4 text-center">{flightData.passengerSeats?.length || 1}</span>
                    <button 
                      onClick={() => handlePassengerCountChange((flightData.passengerSeats?.length || 1) + 1)}
                      className="text-blue-600 font-bold w-6 h-6 flex items-center justify-center hover:bg-white rounded-full transition-all"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {(flightData.passengerSeats || [{ name: '', seat: '' }]).map((p, idx) => (
                    <div key={idx} className="flex gap-2 animate-ios" style={{ animationDelay: `${idx * 0.1}s` }}>
                      <input 
                        type="text" 
                        placeholder={`Nombre pasajero ${idx + 1}`}
                        value={p.name}
                        onChange={e => updatePassenger(idx, 'name', e.target.value)}
                        className="flex-1 bg-white border border-gray-100 rounded-[1.2rem] px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                      />
                      <input 
                        type="text" 
                        placeholder="Asiento" 
                        value={p.seat}
                        onChange={e => updatePassenger(idx, 'seat', e.target.value.toUpperCase())}
                        className="w-24 bg-white border border-gray-100 rounded-[1.2rem] px-3 py-3 text-xs font-bold text-center focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="h-px bg-gray-100/50 my-4" />

              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 ml-4">Localizador (PNR)</label>
                <input 
                  type="text" 
                  placeholder="X7Y2Z9" 
                  value={flightData.confirmationCode || ''}
                  onChange={e => setFlightData({...flightData, confirmationCode: e.target.value.toUpperCase()})}
                  className="w-full bg-white border border-gray-100 rounded-[1.2rem] px-5 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                />
              </div>

              <button 
                onClick={saveFlightData}
                className="w-full bg-gray-900 text-white rounded-[1.5rem] py-5 font-black text-[10px] uppercase tracking-widest shadow-xl ios-btn-active mt-2"
              >
                Guardar Información
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-10 animate-ios">
             <div className="mb-6">
                <h3 className="text-xl font-black mb-6 flex items-center gap-3 text-gray-900">
                  <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
                     <Icons.Plus />
                  </div>
                  Nuevo Documento
                </h3>
                
                <div className="glass p-6 rounded-[2.5rem] ios-shadow space-y-5 border-white/60">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-widest text-blue-600 ml-4">Nombre</label>
                    <input 
                      type="text" 
                      placeholder="Ej: Confirmación Airbnb..." 
                      value={docName}
                      onChange={e => setDocName(e.target.value)}
                      className="w-full bg-white border border-gray-100 rounded-[1.5rem] px-5 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(['flight', 'hotel', 'other'] as const).map(type => (
                      <button 
                        key={type}
                        onClick={() => setDocType(type)}
                        className={`py-3 rounded-2xl text-[10px] font-black uppercase tracking-tighter transition-all ${docType === type ? 'bg-gray-900 text-white shadow-xl' : 'bg-white text-gray-400 border border-gray-100'}`}
                      >
                        {type === 'flight' ? 'Vuelo' : type === 'hotel' ? 'Hotel' : 'Otro'}
                      </button>
                    ))}
                  </div>

                  <div className="border-t border-gray-100/50 pt-4 space-y-4">
                    <div className="flex bg-gray-100/50 p-1.5 rounded-2xl">
                      <button onClick={() => setContentType('text')} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${contentType === 'text' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Texto</button>
                      <button onClick={() => setContentType('file')} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${contentType === 'file' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-400'}`}>Archivo</button>
                    </div>

                    {contentType === 'text' ? (
                      <textarea 
                        placeholder="Escribe notas o pega texto..."
                        value={textContent}
                        onChange={e => setTextContent(e.target.value)}
                        className="w-full bg-white border border-gray-100 rounded-[1.5rem] px-5 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 min-h-[100px] shadow-sm"
                      />
                    ) : (
                      <div onClick={() => fileInputRef.current?.click()} className="w-full aspect-[3/1] bg-white border-2 border-dashed border-gray-100 rounded-[1.5rem] flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/80 transition-all overflow-hidden">
                        <input type="file" ref={fileInputRef} className="hidden" accept="image/*,application/pdf" onChange={handleFileUpload} />
                        {fileContent ? (
                          <p className="text-[10px] text-blue-600 font-black uppercase tracking-widest">{fileContent.mime.split('/')[1].toUpperCase()} Cargado</p>
                        ) : (
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Adjuntar archivo</p>
                        )}
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={addDoc}
                    className="w-full bg-blue-600 text-white rounded-[1.5rem] py-5 font-black text-sm shadow-2xl shadow-blue-200 ios-btn-active transition-all"
                  >
                    Guardar Documento
                  </button>
                </div>
             </div>

             <div>
                <div className="flex justify-between items-end mb-6 px-2">
                   <h3 className="text-xl font-black text-gray-900">Historial</h3>
                   <span className="text-[10px] font-black text-gray-400 uppercase">{trip.documents.length} archivos</span>
                </div>
                
                <div className="space-y-4">
                  {trip.documents.length === 0 ? (
                    <div className="glass rounded-[2.5rem] p-12 text-center border-dashed border-gray-100">
                      <p className="text-gray-300 text-[10px] font-black uppercase tracking-widest">Sin documentos</p>
                    </div>
                  ) : (
                    trip.documents.map(doc => (
                      <div key={doc.id} onClick={() => setViewingDoc(doc)} className="glass ios-shadow rounded-[2rem] p-4 flex items-center justify-between group cursor-pointer border-white/50 ios-btn-active">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${doc.type === 'flight' ? 'bg-orange-50 text-orange-600' : doc.type === 'hotel' ? 'bg-blue-50 text-blue-600' : 'bg-indigo-50 text-indigo-600'}`}>
                            {doc.contentType === 'text' ? <Icons.Text /> : <Icons.Files />}
                          </div>
                          <div>
                            <p className="font-black text-gray-900 text-sm">{doc.name}</p>
                            <p className="text-gray-400 text-[8px] uppercase font-black tracking-widest">{doc.type}</p>
                          </div>
                        </div>
                        <button onClick={(e) => { e.stopPropagation(); confirmRemoveDoc(doc.id); }} className="text-gray-200 hover:text-red-500 p-2"><Icons.Trash /></button>
                      </div>
                    ))
                  )}
                </div>
             </div>
          </section>
        )}
      </div>

      {/* Visor de Documentos Mejorado con Portal */}
      {viewingDoc && createPortal(
        <div className="fixed inset-0 z-[150] flex flex-col bg-black/95 backdrop-blur-3xl animate-ios no-print">
          {/* Header del Visor */}
          <div className="safe-top flex justify-between items-center px-6 py-4 border-b border-white/10 glass">
            <div>
              <h4 className="text-white font-black text-lg truncate max-w-[200px]">{viewingDoc.name}</h4>
              <p className="text-white/40 text-[9px] font-black uppercase tracking-widest">{viewingDoc.contentType}</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => handlePrint()}
                className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center"
              >
                <Icons.Share className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setViewingDoc(null)}
                className="w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center font-bold"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
          </div>

          {/* Contenido del Visor */}
          <div 
            ref={viewerRef}
            className="flex-1 overflow-auto flex items-start justify-center p-4 touch-pan-x touch-pan-y"
            onDoubleClick={handleResetZoom}
          >
            <div 
              style={{ transform: `scale(${zoomScale})`, transformOrigin: 'top center', transition: 'transform 0.2s ease-out' }}
              className="w-full flex justify-center"
            >
              {viewingDoc.contentType === 'text' ? (
                <div className="bg-white/10 p-8 rounded-3xl text-white font-medium leading-relaxed whitespace-pre-wrap max-w-2xl border border-white/10 text-sm">
                  {viewingDoc.content}
                </div>
              ) : (
                viewingDoc.mimeType?.startsWith('image/') ? (
                  <img 
                    src={viewingDoc.content} 
                    className="max-w-full h-auto rounded-lg shadow-2xl pointer-events-none" 
                    alt={viewingDoc.name} 
                  />
                ) : (
                  <div className="w-full h-[80vh] flex flex-col items-center gap-4">
                    <iframe 
                      src={viewingDoc.content} 
                      className="w-full h-full rounded-2xl border-none" 
                      title={viewingDoc.name} 
                    />
                    <p className="text-white/40 text-[10px] font-black uppercase text-center px-10">
                      Usa los controles del PDF nativos para navegar por las páginas.
                    </p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Toolbar de Zoom */}
          <div className="safe-bottom px-8 py-6 flex justify-center gap-4 border-t border-white/10 bg-black/50">
            <div className="flex bg-white/10 p-1.5 rounded-2xl items-center gap-4 backdrop-blur-xl border border-white/10">
              <button 
                onClick={() => handleZoom(-0.25)}
                className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center font-black active:scale-90 transition-transform"
              >
                -
              </button>
              <div className="px-4">
                <span className="text-white font-black text-[10px] uppercase tracking-widest">
                  {Math.round(zoomScale * 100)}%
                </span>
              </div>
              <button 
                onClick={() => handleZoom(0.25)}
                className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center font-black active:scale-90 transition-transform"
              >
                +
              </button>
            </div>
            
            <button 
              onClick={handleResetZoom}
              className="px-6 py-2 rounded-2xl bg-white/10 text-white font-black text-[9px] uppercase tracking-widest backdrop-blur-xl border border-white/10"
            >
              Ajustar
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
