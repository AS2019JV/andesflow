"use client";

import React from 'react';
import { useTOCStore } from '@/store/useTOCStore';
import { ScreamTank } from './ScreamTank';

export const BossPanel: React.FC = () => {
  const {
    equipos,
    isSimulating,
    isDemoMode,
    isKioskMode,
    ovenTempInput,
    manualPrepSpeed,
    haccpQuarantine,
    startSimulation,
    stopSimulation,
    updateTemp,
    updatePrepSpeed,
    triggerManualDump,
    triggerManualDepletion,
    setQualityModal,
    setKioskMode
  } = useTOCStore();

  const hornoData = equipos.find(eq => eq.id === 1);
  const throughputTotal = hornoData ? Number(hornoData.throughput_acumulado) : 0.00;
  const isOvenStopped = haccpQuarantine || (hornoData ? hornoData.estado_buffer === 'ROJO' : false);

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center">
        <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">Panel de Control Directivo</h2>
        
        {/* Toggle Kiosk Display mode for giant screens */}
        <button
          onClick={() => setKioskMode(!isKioskMode)}
          className={`px-3 py-1 rounded text-[10px] font-mono uppercase tracking-wider transition-all duration-300 border ${
            isKioskMode 
              ? 'bg-cyan-950/40 text-cyan-400 border-cyan-500/30' 
              : 'bg-slate-900/30 text-slate-400 border-slate-800'
          }`}
        >
          📺 Modo Pantalla Gigante: {isKioskMode ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Main Throughput Financial Tracker Card */}
      <div className="p-8 bg-slate-900/30 border border-slate-900/80 backdrop-blur-md rounded-2xl relative overflow-hidden group shadow-2xl">
        <div className={`absolute left-0 top-0 w-[3px] h-full transition-colors duration-500 ${
          haccpQuarantine ? 'bg-red-500 animate-pulse' : 'bg-cyan-500'
        }`} />
        
        <div className="flex justify-between items-start">
          <span className="text-xs uppercase font-sans text-slate-400 tracking-wider">
            Throughput de Planta Generado ($T$)
          </span>
          {haccpQuarantine && (
            <span className="text-[9px] font-mono px-2 py-0.5 bg-red-950/50 text-red-500 border border-red-800/40 rounded animate-bounce">
              BLOQUEADO
            </span>
          )}
        </div>

        <div className="font-mono text-5xl font-bold text-white mt-4 tracking-tight">
          ${throughputTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <p className="text-[11px] text-slate-500 mt-3 leading-relaxed">
          Flujo neto liberado en tiempo real. Subordinado por la velocidad de la restricción del Horno.
        </p>
      </div>

      {/* Dynamic Action Trigger Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Simulation starter toggle */}
        <div className="p-5 bg-slate-900/20 border border-slate-900 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Motor de Planta</span>
          <button
            onClick={isSimulating ? stopSimulation : startSimulation}
            className={`mt-3 w-full py-2.5 rounded-lg text-xs font-mono uppercase tracking-wider transition-all duration-300 ${
              isSimulating 
                ? 'bg-rose-950/30 text-rose-400 border border-rose-900/60 hover:bg-rose-950/50' 
                : 'bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400'
            }`}
          >
            {isSimulating ? '🛑 Apagar Planta' : '⚡ Encender Planta'}
          </button>
        </div>

        {/* Buffer Health zone indicator */}
        {hornoData && (
          <div className="p-5 bg-slate-900/20 border border-slate-900 rounded-xl flex flex-col justify-between">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Zona de Amortiguador</span>
            <div className="mt-2 flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${
                hornoData.estado_buffer === 'VERDE' ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' :
                hornoData.estado_buffer === 'ROJO' ? 'bg-rose-500 shadow-[0_0_8px_#f43f5e]' : 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
              }`} />
              <div className={`text-base font-mono font-bold ${
                hornoData.estado_buffer === 'VERDE' ? 'text-emerald-400' :
                hornoData.estado_buffer === 'ROJO' ? 'text-rose-400' : 'text-amber-400'
              }`}>
                {hornoData.estado_buffer}
              </div>
            </div>
            <div className="text-xs text-slate-400 mt-1 font-mono">
              {hornoData.horas_autonomia.toFixed(1)} hrs autonomía
            </div>
          </div>
        )}
      </div>

      {/* HACCP Compliance Dashboard and Interactive Temperature Sensor */}
      <div className="p-6 bg-slate-900/40 border border-slate-800/80 backdrop-blur-md rounded-2xl flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-widest">
            Sensor de Inocuidad HACCP
          </span>
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
            haccpQuarantine 
              ? 'bg-rose-950/40 text-rose-500 border border-rose-800/30' 
              : 'bg-emerald-950/40 text-emerald-400 border border-emerald-800/30'
          }`}>
            {haccpQuarantine ? '⚠️ CUARENTENA' : '✅ CONFORME'}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-baseline">
            <span className="text-xs text-slate-500">Ajuste de Temperatura Horno:</span>
            <span className={`font-mono text-2xl font-bold ${
              ovenTempInput < 68.0 ? 'text-red-500 animate-pulse' : 'text-slate-200'
            }`}>
              {ovenTempInput.toFixed(1)}°C
            </span>
          </div>
          <input 
            type="range" 
            min="64.0" 
            max="78.0" 
            step="0.1" 
            value={ovenTempInput} 
            onChange={(e) => updateTemp(parseFloat(e.target.value))}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-[9px] text-slate-600 font-mono">
            <span>64.0°C (Crítico)</span>
            <span className="text-rose-500 font-bold">Límite HACCP: 68.0°C</span>
            <span>78.0°C (Ideal)</span>
          </div>
        </div>

        {/* Quarantine override trigger alert */}
        {haccpQuarantine && (
          <div className="p-4 bg-rose-950/20 border border-rose-900/40 rounded-xl flex flex-col gap-3">
            <p className="text-xs text-rose-400 leading-relaxed font-sans">
              <strong>⚠️ Bloqueo Biológico Activo:</strong> La temperatura cayó por debajo de 68.0°C. La producción del Horno se ha bloqueado y el Throughput se congeló.
            </p>
            <button
              onClick={() => setQualityModal(true)}
              className="px-4 py-2 bg-rose-900/40 hover:bg-rose-900/60 text-rose-200 border border-rose-800/60 rounded-lg text-xs font-mono uppercase tracking-wider transition-all"
            >
              Autorizar Desbloqueo Calidad
            </button>
          </div>
        )}
      </div>

      {/* Manual Plant overrides */}
      <div className="bg-slate-900/30 border border-slate-900 p-6 rounded-2xl flex flex-col gap-4 shadow-xl">
        <span className="text-xs font-mono font-medium text-slate-400 uppercase tracking-widest">
          Controles Manuales de Escenarios
        </span>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button 
            onClick={triggerManualDump}
            className="px-4 py-3 bg-emerald-950/20 border border-emerald-900/40 hover:bg-emerald-950/40 text-emerald-300 rounded-xl text-xs font-mono uppercase tracking-wider transition-all duration-300"
          >
            Inyectar Buffer (+3.0h)
          </button>
          
          <button 
            onClick={triggerManualDepletion}
            className="px-4 py-3 bg-rose-950/20 border border-rose-900/40 hover:bg-rose-950/40 text-rose-300 rounded-xl text-xs font-mono uppercase tracking-wider transition-all duration-300"
          >
            Purgar Buffer (-3.0h)
          </button>
        </div>

        {/* Preparation Speed Slider */}
        <div className="flex flex-col gap-2 pt-2 border-t border-slate-900">
          <div className="flex justify-between items-baseline">
            <span className="text-xs text-slate-500">Ritmo de Alimentación Molienda (Buffer):</span>
            <span className="font-mono text-sm font-bold text-amber-400">
              +{manualPrepSpeed.toFixed(2)}h / 2s
            </span>
          </div>
          <input 
            type="range" 
            min="0.0" 
            max="0.6" 
            step="0.05" 
            value={manualPrepSpeed} 
            onChange={(e) => updatePrepSpeed(parseFloat(e.target.value))}
            className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-[9px] text-slate-600 font-mono">
            <span>0.0h (Apagado)</span>
            <span>0.2h (Equilibrado)</span>
            <span className="text-emerald-500 font-bold">0.6h (Exceso WIP)</span>
          </div>
        </div>
      </div>

      {/* ScreamTank Render in Left Column if NOT in Kiosk Mode */}
      {!isKioskMode && hornoData && (
        <ScreamTank 
          level={haccpQuarantine ? 0 : (Number(hornoData.horas_autonomia) / 8.0) * 100} 
          isStopped={isOvenStopped}
          throughputPerHour={isOvenStopped ? 0.0 : 35}
        />
      )}
    </div>
  );
};
