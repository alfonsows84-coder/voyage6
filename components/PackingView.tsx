
import React, { useState, memo, useCallback, useEffect, useRef } from 'react';
import { Trip, Suitcase, PackingItem } from '../types';
import { Icons } from '../constants';
import { ConfirmDialog } from './ConfirmDialog';

interface PackingViewProps {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
}

export const PackingView: React.FC<PackingViewProps> = memo(({ trip, onUpdate }) => {
  const [selectedSuitcaseId, setSelectedSuitcaseId] = useState<string | null>(null);
  const [showAddSuitcase, setShowAddSuitcase] = useState(false);
  const [newItemText, setNewItemText] = useState('');
  const [newItemImage, setNewItemImage] = useState<string | null>(null);
  
  // Confirmation states
  const [confirmDeleteSuitcase, setConfirmDeleteSuitcase] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State for new suitcase form
  const [suitcaseForm, setSuitcaseForm] = useState({
    name: '',
    type: 'cabin' as Suitcase['type'],
    maxWeight: 10,
    dimensions: ''
  });

  // Auto-select the first suitcase if none is selected and suitcases exist
  useEffect(() => {
    if (!selectedSuitcaseId && trip.suitcases && trip.suitcases.length > 0) {
      setSelectedSuitcaseId(trip.suitcases[0].id);
    }
  }, [trip.suitcases, selectedSuitcaseId]);

  const activeSuitcase = trip.suitcases?.find(s => s.id === selectedSuitcaseId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewItemImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSuitcase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suitcaseForm.name) return;

    const newId = Math.random().toString(36).substr(2, 9);
    const newSuitcase: Suitcase = {
      id: newId,
      name: suitcaseForm.name,
      type: suitcaseForm.type,
      maxWeight: suitcaseForm.maxWeight,
      dimensions: suitcaseForm.dimensions,
      items: []
    };

    onUpdate({ ...trip, suitcases: [...(trip.suitcases || []), newSuitcase] });
    setSuitcaseForm({ name: '', type: 'cabin', maxWeight: 10, dimensions: '' });
    setShowAddSuitcase(false);
    setSelectedSuitcaseId(newId);
  };

  const removeSuitcase = () => {
    if (confirmDeleteSuitcase) {
      const remainingSuitcases = trip.suitcases.filter(s => s.id !== confirmDeleteSuitcase);
      onUpdate({ ...trip, suitcases: remainingSuitcases });
      if (selectedSuitcaseId === confirmDeleteSuitcase) {
        setSelectedSuitcaseId(remainingSuitcases.length > 0 ? remainingSuitcases[0].id : null);
      }
      setConfirmDeleteSuitcase(null);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemText || !selectedSuitcaseId) return;

    const newItem: PackingItem = {
      id: Math.random().toString(36).substr(2, 9),
      text: newItemText,
      image: newItemImage || undefined,
      completed: false
    };

    const updatedSuitcases = trip.suitcases.map(s => {
      if (s.id === selectedSuitcaseId) {
        return { ...s, items: [...s.items, newItem] };
      }
      return s;
    });

    onUpdate({ ...trip, suitcases: updatedSuitcases });
    setNewItemText('');
    setNewItemImage(null);
  };

  const removeItem = () => {
    if (confirmDeleteItem) {
      const updatedSuitcases = trip.suitcases.map(s => {
        if (s.id === selectedSuitcaseId) {
          return { ...s, items: s.items.filter(i => i.id !== confirmDeleteItem) };
        }
        return s;
      });
      onUpdate({ ...trip, suitcases: updatedSuitcases });
      setConfirmDeleteItem(null);
    }
  };

  const toggleItem = useCallback((itemId: string) => {
    if (!selectedSuitcaseId) return;
    const updated = trip.suitcases.map(s => {
      if (s.id === selectedSuitcaseId) {
        return { ...s, items: s.items.map(i => i.id === itemId ? { ...i, completed: !i.completed } : i) };
      }
      return s;
    });
    onUpdate({ ...trip, suitcases: updated });
  }, [trip, selectedSuitcaseId, onUpdate]);

  return (
    <div className="flex flex-col animate-ios">
      <ConfirmDialog 
        isOpen={!!confirmDeleteSuitcase}
        title="¿Eliminar maleta?"
        message="Esta maleta y todo su contenido serán borrados definitivamente."
        onConfirm={removeSuitcase}
        onCancel={() => setConfirmDeleteSuitcase(null)}
      />
      <ConfirmDialog 
        isOpen={!!confirmDeleteItem}
        title="¿Eliminar objeto?"
        message="Se borrará el ítem de tu lista de equipaje."
        onConfirm={removeItem}
        onCancel={() => setConfirmDeleteItem(null)}
      />

      {/* Suitcase Navigation Tabs */}
      <div className="sticky top-0 z-30 bg-[#f0f2f5]/80 backdrop-blur-xl px-6 py-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {trip.suitcases && trip.suitcases.map(s => (
            <button
              key={s.id}
              onClick={() => { setSelectedSuitcaseId(s.id); setShowAddSuitcase(false); }}
              className={`flex-shrink-0 px-5 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all ${
                selectedSuitcaseId === s.id && !showAddSuitcase
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-100'
                  : 'bg-white text-gray-400 border border-white/50'
              }`}
            >
              {s.name}
            </button>
          ))}
          <button
            onClick={() => setShowAddSuitcase(true)}
            className={`flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
              showAddSuitcase 
                ? 'bg-gray-900 text-white shadow-xl' 
                : 'bg-white/50 text-blue-600 border border-dashed border-blue-200'
            }`}
          >
            <Icons.Plus />
          </button>
        </div>
      </div>

      <div className="px-6 pb-32">
        {showAddSuitcase ? (
          <div className="mt-4 glass p-8 rounded-[2.5rem] ios-shadow border-blue-50/50 animate-ios">
            <header className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-black text-gray-900 leading-none">Nueva Maleta</h3>
                <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest mt-1">Añadir al equipaje</p>
              </div>
              <button onClick={() => setShowAddSuitcase(false)} className="text-gray-300">
                <Icons.Plus className="rotate-45 w-6 h-6" />
              </button>
            </header>
            
            <form onSubmit={handleAddSuitcase} className="space-y-5">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-gray-400 ml-4">¿Cómo se llama?</label>
                <input 
                  type="text" 
                  placeholder="Ej: Mochila de montaña"
                  value={suitcaseForm.name}
                  onChange={e => setSuitcaseForm({...suitcaseForm, name: e.target.value})}
                  className="w-full bg-white border border-gray-100 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['personal', 'cabin', 'checked'] as const).map(type => (
                  <button 
                    key={type}
                    type="button"
                    onClick={() => setSuitcaseForm({...suitcaseForm, type})}
                    className={`py-4 rounded-2xl text-[8px] font-black uppercase tracking-widest transition-all ${
                      suitcaseForm.type === type ? 'bg-gray-900 text-white shadow-xl' : 'bg-white text-gray-400 border border-gray-100'
                    }`}
                  >
                    {type === 'personal' ? 'Personal' : type === 'cabin' ? 'Cabina' : 'Bodega'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-gray-400 ml-4">Peso Máx (kg)</label>
                  <input 
                    type="number" 
                    value={suitcaseForm.maxWeight}
                    onChange={e => setSuitcaseForm({...suitcaseForm, maxWeight: Number(e.target.value)})}
                    className="w-full bg-white border border-gray-100 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-gray-400 ml-4">Medidas</label>
                  <input 
                    type="text" 
                    placeholder="40x30x15"
                    value={suitcaseForm.dimensions}
                    onChange={e => setSuitcaseForm({...suitcaseForm, dimensions: e.target.value})}
                    className="w-full bg-white border border-gray-100 rounded-2xl px-6 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                  />
                </div>
              </div>
              
              <button 
                type="submit"
                className="w-full bg-blue-600 text-white py-5 rounded-[1.8rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-blue-200 ios-btn-active mt-4"
              >
                Registrar Maleta
              </button>
            </form>
          </div>
        ) : activeSuitcase ? (
          <div key={activeSuitcase.id} className="mt-4 animate-ios">
            <header className="mb-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-2xl font-black text-gray-900 leading-tight">{activeSuitcase.name}</h3>
                  <div className="flex gap-2 mt-1.5">
                    <span className="text-[8px] font-black text-blue-600 uppercase bg-blue-50/50 px-2 py-0.5 rounded-full border border-blue-100/50">
                      {activeSuitcase.type === 'cabin' ? 'Cabina' : activeSuitcase.type === 'checked' ? 'Bodega' : 'Personal'}
                    </span>
                    {activeSuitcase.maxWeight > 0 && (
                      <span className="text-[8px] font-black text-gray-500 uppercase bg-gray-100 px-2 py-0.5 rounded-full">
                        {activeSuitcase.maxWeight} KG Máx
                      </span>
                    )}
                  </div>
                </div>
                <button 
                  onClick={(e) => { e.stopPropagation(); setConfirmDeleteSuitcase(activeSuitcase.id); }}
                  className="w-8 h-8 rounded-full bg-red-50 text-red-400 flex items-center justify-center transition-all hover:bg-red-100"
                >
                  <Icons.Trash />
                </button>
              </div>

              <div className="bg-white/40 p-1 rounded-[1.2rem] glass ios-shadow">
                <div className="h-2 w-full bg-gray-100/50 rounded-full overflow-hidden relative shadow-inner">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(37,99,235,0.4)]" 
                    style={{ width: `${(activeSuitcase.items.filter(i => i.completed).length / (activeSuitcase.items.length || 1)) * 100}%` }} 
                  />
                </div>
              </div>
            </header>

            <form onSubmit={handleAddItem} className="mb-6 space-y-3">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Añadir ítem..."
                  value={newItemText}
                  onChange={e => setNewItemText(e.target.value)}
                  className="flex-1 bg-white border border-gray-100 rounded-xl px-5 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-sm transition-all"
                />
                <button 
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all shadow-sm ${newItemImage ? 'bg-blue-100 text-blue-600' : 'bg-white text-gray-400 border border-gray-100'}`}
                >
                  <Icons.Camera />
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
                </button>
                <button type="submit" className="bg-blue-600 text-white w-12 h-12 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100 ios-btn-active">
                  <Icons.Plus />
                </button>
              </div>
              {newItemImage && (
                <div className="relative w-16 h-16 rounded-lg overflow-hidden border-2 border-blue-200 animate-ios">
                  <img src={newItemImage} className="w-full h-full object-cover" alt="preview" />
                  <button 
                    onClick={() => setNewItemImage(null)}
                    className="absolute top-0 right-0 bg-red-500 text-white rounded-bl-lg p-0.5"
                  >
                    <Icons.Plus className="rotate-45 w-3 h-3" />
                  </button>
                </div>
              )}
            </form>

            <div className="grid grid-cols-1 gap-2">
              {activeSuitcase.items.length === 0 ? (
                <div className="text-center py-12 glass rounded-3xl border-dashed border-gray-200 opacity-30">
                  <Icons.Suitcase className="w-8 h-8 mx-auto mb-2" />
                  <p className="font-black text-[9px] uppercase tracking-widest">Sin objetos</p>
                </div>
              ) : (
                activeSuitcase.items.map(item => (
                  <div 
                    key={item.id} 
                    onClick={() => toggleItem(item.id)} 
                    className={`glass py-3 px-4 rounded-2xl flex items-center gap-3 transition-all group cursor-pointer ${
                      item.completed ? 'opacity-50 grayscale bg-gray-50/20' : 'ios-shadow bg-white/80'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                      item.completed ? 'bg-blue-600 border-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.4)]' : 'bg-white border-gray-200 shadow-inner'
                    }`}>
                      {item.completed && <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>

                    {item.image && (
                      <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white shadow-sm">
                        <img src={item.image} className="w-full h-full object-cover" alt={item.text} />
                      </div>
                    )}

                    <span className={`flex-1 text-[13px] font-bold transition-all truncate ${item.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                      {item.text}
                    </span>
                    
                    <button 
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteItem(item.id); }}
                      className="w-8 h-8 rounded-full text-gray-300 hover:text-red-500 transition-opacity opacity-0 group-hover:opacity-100 flex items-center justify-center"
                    >
                      <Icons.Trash />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-32 animate-ios">
            <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-8">
              <Icons.Suitcase className="w-10 h-10 text-blue-200" />
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-2">Prepara tus Maletas</h3>
            <p className="text-gray-400 text-xs font-medium max-w-[200px] mx-auto mb-10 leading-relaxed">
              Organiza tu equipaje por maletas y no olvides nada importante.
            </p>
            <button 
              onClick={() => setShowAddSuitcase(true)}
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-blue-100 ios-btn-active"
            >
              Crear Primera Maleta
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
