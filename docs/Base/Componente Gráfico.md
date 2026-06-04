"use client";

import React from 'react';

interface ScreamTankProps {
  level: number; // Porcentaje de 0 a 100
  isStopped: boolean;
  throughputPerHour: number;
}

export const ScreamTank: React.FC<ScreamTankProps> = ({ level, isStopped, throughputPerHour }) => {
  // Asegurar límites del porcentaje visual
  const percentage = Math.min(Math.max(level, 0), 100);

  return (
    <div className="flex flex-col items-center p-6 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl w-full">
      <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider mb-4">Utilización del Drum</h3>
      
      {/* Estructura Cilíndrica Estilo Monsters Inc */}
      <div className="w-24 h-64 border border-slate-800 rounded-full relative overflow-hidden bg-slate-950 flex items-end shadow-inner shadow-black">
        
        {/* Fluido de Energía Neón Fluido */}
        <div 
          className={`w-full transition-all duration-1000 ease-in-out bg-gradient-to-t relative ${
            isStopped 
              ? 'from-rose-600 to-orange-500 animate-pulse' 
              : 'from-cyan-500 to-blue-500'
          }`}
          style={{ height: `${percentage}%` }}
        >
          {/* Brillo de Superficie del Líquido */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/30 blur-[1px]" />
        </div>

        {/* Rejilla de Medición Industrial superpuesta */}
        <div className="absolute inset-0 flex flex-col justify-between p-4 text-[10px] font-mono text-slate-600 select-none pointer-events-none">
          <div>-- 100%</div>
          <div>-- 75%</div>
          <div>-- 50%</div>
          <div>-- 24%</div>
          <div>-- 0%</div>
        </div>
      </div>

      {/* Marcador Financiero Monoespaciado */}
      <div className="mt-4 text-center">
        <span className="text-[11px] font-sans uppercase text-slate-500 block tracking-widest">Rendimiento</span>
        <span className="font-mono text-xl font-bold text-cyan-400 tracking-tight">
          +${throughputPerHour.toFixed(2)}/min
        </span>
      </div>
    </div>
  );
};

///components/ScreamTank.tsx