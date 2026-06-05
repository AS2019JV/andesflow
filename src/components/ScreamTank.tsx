"use client";

import React from 'react';

interface ScreamTankProps {
  level: number; // Percentage from 0 to 100
  isStopped: boolean;
  throughputPerHour: number;
  isKioskMode?: boolean; // Toggles larger display metrics for giant plant displays
}

export const ScreamTank: React.FC<ScreamTankProps> = ({ level, isStopped, throughputPerHour, isKioskMode = false }) => {
  const percentage = Math.min(Math.max(level, 0), 100);

  return (
    <div className={`flex flex-col items-center bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl w-full transition-all duration-500 hover:border-slate-700/80 shadow-2xl ${
      isKioskMode ? 'p-10 border-slate-700/50 shadow-[0_0_30px_rgba(6,182,212,0.05)]' : 'p-6'
    }`}>
      <h3 className={`font-mono font-medium text-slate-400 uppercase tracking-widest text-center ${
        isKioskMode ? 'text-lg mb-8' : 'text-xs mb-6'
      }`}>
        Utilización del Drum (Hornos)
      </h3>
      
      {/* Cylindrical energy tank structure */}
      <div className={`border border-slate-800/80 rounded-full relative overflow-hidden bg-slate-950 flex items-end shadow-inner shadow-black/80 transition-all duration-500 ${
        isKioskMode ? 'w-44 h-[400px]' : 'w-28 h-72'
      }`}>
        
        {/* Neon energy fluid representation */}
        <div 
          className={`w-full transition-all duration-1000 ease-in-out bg-gradient-to-t relative ${
            isStopped 
              ? 'from-rose-600 via-orange-600 to-amber-500 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.4)]' 
              : 'from-blue-600 via-cyan-500 to-teal-400 shadow-[0_0_25px_rgba(6,182,212,0.4)]'
          }`}
          style={{ height: `${percentage}%` }}
        >
          {/* Surface Liquid Highlight */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-white/40 blur-[1px]" />
          {/* Wave effect */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,transparent_50%,rgba(255,255,255,0.1)_50%)] bg-[length:12px_100%] opacity-15" />
        </div>

        {/* Industrial measurement ruler */}
        <div className={`absolute inset-0 flex flex-col justify-between font-mono text-slate-600 select-none pointer-events-none z-10 ${
          isKioskMode ? 'p-8 text-xs' : 'p-6 text-[10px]'
        }`}>
          <div className="flex justify-between items-center w-full"><span>-- 100%</span><span className="w-2.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 75%</span><span className="w-2.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 50%</span><span className="w-2.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 25%</span><span className="w-2.5 h-[1px] bg-slate-800"></span></div>
          <div className="flex justify-between items-center w-full"><span>-- 0%</span><span className="w-2.5 h-[1px] bg-slate-800"></span></div>
        </div>

        {/* Highlights representing glass refraction */}
        <div className="absolute inset-y-0 left-3 w-1 bg-white/10 blur-[0.5px] rounded-full pointer-events-none" />
        <div className="absolute inset-y-0 right-3 w-2.5 bg-white/5 blur-[1px] rounded-full pointer-events-none" />
      </div>

      {/* Financial throughput rating display */}
      <div className={`text-center ${isKioskMode ? 'mt-8' : 'mt-6'}`}>
        <span className={`font-mono uppercase text-slate-500 block tracking-widest ${
          isKioskMode ? 'text-xs mb-2' : 'text-[10px] mb-1'
        }`}>
          Rendimiento Financiero
        </span>
        <span className={`font-mono font-bold tracking-tight transition-colors duration-300 ${
          isStopped ? 'text-rose-500 animate-pulse' : 'text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.25)]'
        } ${isKioskMode ? 'text-4xl' : 'text-2xl'}`}>
          {isStopped ? '$0.00' : `+$${throughputPerHour.toFixed(2)}`}<span className="text-xs text-slate-500 font-sans font-normal lowercase ml-1">/min</span>
        </span>
      </div>
    </div>
  );
};
