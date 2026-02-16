
import React, { useState } from 'react';
import { Trip, ListItem } from '../types';
import { Icons } from '../constants';
import { suggestTodoList } from '../services/geminiService';
import { ConfirmDialog } from './ConfirmDialog';

interface TodoViewProps {
  trip: Trip;
  onUpdate: (trip: Trip) => void;
  setLoading: (loading: boolean) => void;
}

export const TodoView: React.FC<TodoViewProps> = ({ trip, onUpdate, setLoading }) => {
  const [newItem, setNewItem] = useState('');
  const [newDate, setNewDate] = useState('');
  
  // Confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    const newList = trip.todoList.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    onUpdate({ ...trip, todoList: newList });
  };

  const removeItem = () => {
    if (confirmDeleteId) {
      const newList = trip.todoList.filter(item => item.id !== confirmDeleteId);
      onUpdate({ ...trip, todoList: newList });
      setConfirmDeleteId(null);
    }
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem) return;
    const item: ListItem = {
      id: Math.random().toString(36).substr(2, 9),
      text: newItem,
      dueDate: newDate || undefined,
      completed: false,
      category: 'Pendiente'
    };
    onUpdate({ ...trip, todoList: [...trip.todoList, item] });
    setNewItem('');
    setNewDate('');
  };

  const handleGenerateAI = async () => {
    setLoading(true);
    try {
      const suggested = await suggestTodoList(trip.destination);
      const items: ListItem[] = suggested.map((s: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        text: s.text,
        category: s.category || 'Preparación',
        completed: false
      }));
      onUpdate({ ...trip, todoList: [...trip.todoList, ...items] });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pb-32 p-4 animate-ios">
      <ConfirmDialog 
        isOpen={!!confirmDeleteId}
        title="¿Eliminar tarea?"
        message="Esta tarea será eliminada definitivamente de tu lista de pendientes."
        onConfirm={removeItem}
        onCancel={() => setConfirmDeleteId(null)}
      />

      <header className="mb-6 flex justify-between items-center px-2">
        <div>
          <h2 className="text-2xl font-black text-gray-900 leading-none">Checklist</h2>
          <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">Preparativos</p>
        </div>
        <button 
          onClick={handleGenerateAI}
          className="w-10 h-10 rounded-xl glass flex items-center justify-center text-blue-600 shadow-sm ios-btn-active border-blue-50"
          title="Sugerir con IA"
        >
          <Icons.Sparkles />
        </button>
      </header>

      <div className="glass ios-shadow rounded-3xl p-4 mb-6 border-white/80">
        <form onSubmit={addItem} className="space-y-3">
          <input 
            type="text" 
            value={newItem}
            onChange={e => setNewItem(e.target.value)}
            placeholder="Añadir tarea..."
            className="w-full bg-white/50 border-0 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none ring-1 ring-gray-100 focus:ring-blue-500/20 transition-all shadow-sm"
          />
          <div className="flex gap-2">
            <input 
              type="date" 
              value={newDate}
              onChange={e => setNewDate(e.target.value)}
              className="flex-1 bg-white/50 border-0 rounded-xl px-4 py-2 text-[11px] font-bold focus:outline-none ring-1 ring-gray-100 focus:ring-blue-500/20 transition-all shadow-sm text-gray-500"
            />
            <button 
              type="submit" 
              className="bg-blue-600 text-white px-6 rounded-xl shadow-lg shadow-blue-100 ios-btn-active flex items-center justify-center"
            >
              <Icons.Plus />
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-2 px-1">
        {trip.todoList.length === 0 ? (
          <div className="text-center py-12 bg-gray-50/30 rounded-3xl border-2 border-dashed border-gray-100">
             <p className="text-gray-300 font-black uppercase tracking-widest text-[9px]">Lista vacía</p>
          </div>
        ) : (
          trip.todoList.map(item => (
            <div 
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className={`glass ios-shadow rounded-xl p-2.5 flex items-center gap-3 transition-all border-white/40 cursor-pointer ios-btn-active group ${item.completed ? 'opacity-50 grayscale bg-gray-50/10' : ''}`}
            >
              <div className={`w-5 h-5 rounded-full border-[1.5px] flex items-center justify-center transition-all shrink-0 ${item.completed ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-200 shadow-inner'}`}>
                {item.completed && <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
              </div>
              
              <div className="flex-1 min-w-0">
                <p className={`text-[13px] font-bold text-gray-800 transition-all truncate ${item.completed ? 'line-through text-gray-400' : ''}`}>
                  {item.text}
                </p>
                <div className="flex gap-2 items-center mt-0.5">
                  {item.category && (
                    <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">
                      {item.category}
                    </span>
                  )}
                  {item.dueDate && (
                    <span className={`text-[8px] font-black uppercase tracking-widest flex items-center gap-1 ${item.completed ? 'text-gray-300' : 'text-blue-500'}`}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      {new Date(item.dueDate).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                    </span>
                  )}
                </div>
              </div>

              <button 
                onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(item.id); }}
                className="w-8 h-8 rounded-full text-gray-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 flex items-center justify-center shrink-0"
              >
                <Icons.Trash />
              </button>
            </div>
          ))
        )}
      </div>

      {trip.todoList.length > 0 && (
        <div className="mt-6 text-center">
          <p className="text-[9px] font-black text-gray-300 uppercase tracking-[0.2em]">
            {trip.todoList.filter(i => i.completed).length}/{trip.todoList.length} completados
          </p>
        </div>
      )}
    </div>
  );
};
