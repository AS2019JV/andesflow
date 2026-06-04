"use client";

import React from 'react';

interface ScreamTankProps {
  level: number; // Percentage from 0 to 100
  isStopped: boolean;
  throughputPerHour: number;
}

export const ScreamTank: React.FC<ScreamTankProps> = ({ level, isStopped, throughputPerHour }) => {
  // Ensure limits for the visual percentage representation
  const percentage = Math.min(Math.max(level, 0), 100);

  return (
    <div className="flex flex-col items-center p-6 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl w-full transition-all duration-500 hover:border-slate-700/80 shadow-2xl">
      <h3 className="text-xs font-mono font-medium text-slate-400 uppercase tracking-widest mb-6">Utilización del Drum (Hornos)</h3>
      
      {/* Cylindrical Structure (Monsters Inc. energy tank style) */}
      <div className="w-28 h-72 border border-slate-800/80 rounded-full relative overflow-hidden bg-slate-950 flex items-end shadow-inner shadow-black/80">
        
        {/* Neon Fluid Energy */}
        <div 
          className={`w-full transition-all duration-1000 ease-in-out bg-gradient-to-t relative ${
            isStopped 
              ? 'from-rose-600 via-orange-600 to-amber-500 animate-pulse' 
              : 'from-blue-600 via-cyan-500 to-teal-400'
          }`}
          style={{ height: `${percentage}%` }}
        >
          {/* Surface Liquid Highlight */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/40 blur-[1px]" />
          {/* Subtle moving wave effect inside the neon fluid */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,transparent_50%,rgba(255,255,255,0.1)_50%)] bg-[length:8px_100%] opacity-20" />
        </div>

        {/* Industrial measurement ticks overlay */}
        <div className="absolute inset-0 flex flex-col justify-between p-6 text-[10px] font-mono text-slate-600 select-none pointer-events-none z-10">
          <div className="flex justify-between items-center w-full"><span>-- 100%</span><span className="w-1.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 75%</span><span className="w-1.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 50%</span><span className="w-1.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 25%</span><span className="w-1.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 0%</span><span className="w-1.5 h-[1px] bg-slate-800"></span></div>
        </div>

        {/* Glowing glass reflections */}
        <div className="absolute inset-y-0 left-3 w-1 bg-white/10 blur-[0.5px] rounded-full pointer-events-none" />
        <div className="absolute inset-y-0 right-3 w-2 bg-white/5 blur-[1px] rounded-full pointer-events-none" />
      </div>

      {/* Financial Throughput Indicator */}
      <div className="mt-6 text-center">
        <span className="text-[10px] font-mono uppercase text-slate-500 block tracking-widest mb-1">Ritmo Financiero</span>
        <span className={`font-mono text-2xl font-bold tracking-tight transition-colors duration-300 ${
          isStopped ? 'text-rose-500 animate-pulse' : 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.2)]'
        }`}>
          {isStopped ? '$0.00' : `+$${throughputPerHour.toFixed(2)}`}<span className="text-xs text-slate-500 font-sans font-normal lowercase">/min</span>
        </span>
      </div>
    </div>
  );
};
