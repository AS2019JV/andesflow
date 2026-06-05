"use client";

import React from 'react';
import { useTOCStore } from '@/store/useTOCStore';
import { ScreamTank } from './ScreamTank';

export const MonstersLeaderboard: React.FC = () => {
  const {
    equipos,
    operadores,
    haccpQuarantine,
    isKioskMode,
    setKioskMode
  } = useTOCStore();

  const hornoData = equipos.find(eq => eq.id === 1);
  const throughputTotal = hornoData ? Number(hornoData.throughput_acumulado) : 0.00;
  const isOvenStopped = haccpQuarantine || (hornoData ? hornoData.estado_buffer === 'ROJO' : false);
  const bufferStatus = hornoData?.estado_buffer;

  // Render Kiosk Mode layout for giant screens in the plant
  if (isKioskMode) {
    return (
      <div className="fixed inset-0 bg-slate-950 text-slate-100 z-40 p-8 flex flex-col gap-6 overflow-hidden animate-fade-in">
        
        {/* Giant header visible across the floor */}
        <header className="flex justify-between items-center pb-6 border-b border-slate-900">
          <div>
            <div className="flex items-center gap-4">
              <span className="text-sm font-mono tracking-[0.25em] text-cyan-400 uppercase px-3 py-1 rounded border border-cyan-500/30 bg-cyan-950/20">
                Andes Foods Ambato • Scoreboard Planta
              </span>
              {haccpQuarantine && (
                <span className="text-xs font-mono px-3 py-1 bg-red-950/60 text-red-500 border border-red-800/40 rounded animate-pulse">
                  ALERTA INOCUIDAD HACCP
                </span>
              )}
            </div>
            <h1 className="text-5xl font-light tracking-tight mt-3 text-white">
              AndesFlow <span className="font-semibold text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.3)]">TOC</span>
            </h1>
          </div>

          <div className="flex items-center gap-6">
            {/* Giant financial tracker */}
            <div className="text-right">
              <span className="text-[10px] font-mono uppercase text-slate-500 tracking-widest block">Throughput ($T$)</span>
              <span className="font-mono text-5xl font-bold text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.2)]">
                ${throughputTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {/* Exit button */}
            <button
              onClick={() => setKioskMode(false)}
              className="px-4 py-2 border border-slate-800 rounded-xl font-mono text-xs text-slate-400 hover:bg-slate-900 transition-all uppercase tracking-wider"
            >
              Salir TV Mode
            </button>
          </div>
        </header>

        {/* Dynamic Critical Alarms Banners */}
        {haccpQuarantine && (
          <div className="w-full py-4 px-6 bg-red-950/40 border border-red-800/50 rounded-2xl flex items-center justify-between animate-pulse">
            <span className="text-red-400 text-lg font-mono font-bold tracking-wider">
              🚨 ADVERTENCIA HACCP: OVEN TEMPERATURE UNDER COMPLIANCE LIMIT (&lt;68°C) - DETENCIÓN AUTOMÁTICA
            </span>
            <span className="text-xs text-red-500 font-mono font-semibold bg-red-950/60 px-3 py-1 border border-red-800/40 rounded">
              LOTE BLOQUEADO
            </span>
          </div>
        )}

        {bufferStatus === 'VERDE' && (
          <div className="w-full py-4 px-6 bg-emerald-950/30 border border-emerald-800/40 rounded-2xl flex items-center justify-between">
            <span className="text-emerald-400 text-lg font-mono font-bold tracking-wider">
              ⚠️ ALERTA TOC: SOBREPRODUCCIÓN DETECTADA EN PREPARACIÓN - SCORE DE MOLIENDA CONGELADO (WIP MÁXIMO)
            </span>
            <span className="text-xs text-emerald-500 font-mono font-semibold bg-emerald-950/60 px-3 py-1 border border-emerald-800/40 rounded animate-bounce">
              EVITAR CUELLOS DE BOTELLA
            </span>
          </div>
        )}

        {/* 2-Column Split for TV Kiosk: Left is Drum ScreamTank, Right is Rankings */}
        <div className="flex-1 grid grid-cols-12 gap-8 items-stretch overflow-hidden min-h-0">
          
          {/* Cylinder section */}
          <div className="col-span-4 flex items-center justify-center bg-slate-900/10 border border-slate-900/60 rounded-3xl p-6">
            {hornoData && (
              <ScreamTank 
                level={haccpQuarantine ? 0 : (Number(hornoData.horas_autonomia) / 8.0) * 100} 
                isStopped={isOvenStopped}
                throughputPerHour={isOvenStopped ? 0.0 : 35}
                isKioskMode={true}
              />
            )}
          </div>

          {/* Leaderboard section - giant and readable */}
          <div className="col-span-8 flex flex-col gap-4 overflow-y-auto pr-2">
            {operadores.map((op, idx) => {
              const isPenalized = op.equipo_id === 2 && bufferStatus === 'VERDE';
              let rankIcon = <span className="font-mono text-3xl text-slate-700 w-12 text-center">{idx + 1}</span>;
              if (idx === 0) rankIcon = <span className="text-4xl w-12 text-center">🥇</span>;
              else if (idx === 1) rankIcon = <span className="text-4xl w-12 text-center">🥈</span>;
              else if (idx === 2) rankIcon = <span className="text-4xl w-12 text-center">🥉</span>;

              return (
                <div 
                  key={op.id} 
                  className={`flex items-center justify-between p-6 rounded-2xl border transition-all duration-300 ${
                    isPenalized 
                      ? 'bg-emerald-950/15 border-emerald-900/40 opacity-70' 
                      : 'bg-slate-900/30 border-slate-900 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-6">
                    <div>{rankIcon}</div>
                    
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center font-mono text-xl font-bold border ${
                      op.equipo_id === 1 ? 'border-cyan-500/20 bg-cyan-950/30 text-cyan-400' :
                      op.equipo_id === 2 ? 'border-amber-500/20 bg-amber-950/30 text-amber-400' :
                      'border-purple-500/20 bg-purple-950/30 text-purple-400'
                    }`}>
                      {op.nombre_operador.split(' ').map(n => n[0]).join('')}
                    </div>

                    <div>
                      <div className="text-2xl font-semibold text-slate-100 flex items-center gap-3">
                        {op.nombre_operador}
                        {isPenalized && (
                          <span className="text-xs font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                            EXCESO WIP CONGELADO
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-slate-500 font-sans mt-1">
                        {op.rol_piso} • {op.equipo_id === 1 ? 'Drum' : op.equipo_id === 2 ? 'Buffer' : 'Rope'}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-3xl font-bold text-white">
                      {op.score_toc} <span className="text-sm text-slate-500 font-sans font-normal">pts</span>
                    </div>
                    <div className={`text-xs font-mono mt-1.5 tracking-wider ${
                      op.meta_status.includes('CONGELADO') ? 'text-emerald-400 font-bold' :
                      op.meta_status.includes('BLOQUEO') || op.meta_status.includes('PARADA') ? 'text-rose-400 font-extrabold' :
                      op.meta_status.includes('Soporte') ? 'text-amber-400 animate-pulse font-bold' : 'text-slate-400'
                    }`}>
                      {op.meta_status}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer showing simple TOC rules */}
        <footer className="py-4 border-t border-slate-900 flex justify-between items-center text-xs text-slate-500 font-mono">
          <span>REGISTRO DE EFICIENCIA DE PLANTA SUBORDINADO AL CUELLO DE BOTELLA</span>
          <span>ESTADOS: ROJO = DESABASTECIMIENTO | AMARILLO = ÓPTIMO | VERDE = EXCESO WIP (CONGELADO)</span>
        </footer>
      </div>
    );
  }

  // Render Standard Dashboard Layout
  return (
    <div className="flex flex-col gap-6 w-full">
      <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">
        Ranking de Desempeño Operativo
      </h2>
      
      <div className="bg-slate-900/20 border border-slate-900/80 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
        {operadores.map((op, idx) => {
          const isPenalized = op.equipo_id === 2 && bufferStatus === 'VERDE';
          let rankIcon = <span className="font-mono text-slate-600 w-4 text-center">{idx + 1}</span>;
          if (idx === 0) rankIcon = <span>🥇</span>;
          else if (idx === 1) rankIcon = <span>🥈</span>;
          else if (idx === 2) rankIcon = <span>🥉</span>;

          return (
            <div 
              key={op.id} 
              className={`flex items-center justify-between p-4 rounded-xl transition-all duration-300 border ${
                isPenalized 
                  ? 'bg-emerald-950/10 border-emerald-900/30 opacity-75' 
                  : 'bg-slate-900/40 border-slate-900/50 hover:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="w-6 flex justify-center text-sm font-bold">{rankIcon}</div>
                
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-sm font-bold border ${
                  op.equipo_id === 1 ? 'border-cyan-500/20 bg-cyan-950/30 text-cyan-400' :
                  op.equipo_id === 2 ? 'border-amber-500/20 bg-amber-950/30 text-amber-400' :
                  'border-purple-500/20 bg-purple-950/30 text-purple-400'
                }`}>
                  {op.nombre_operador.split(' ').map(n => n[0]).join('')}
                </div>

                <div>
                  <div className="font-medium text-slate-200 flex items-center gap-2">
                    {op.nombre_operador}
                    {isPenalized && (
                      <span className="text-[8px] font-mono px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded animate-pulse">
                        SOBREPRODUCCIÓN
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-sans mt-0.5">
                    {op.rol_piso} • {op.equipo_id === 1 ? 'Drum' : op.equipo_id === 2 ? 'Buffer' : 'Rope'}
                  </div>
                </div>
              </div>

              <div className="text-right">
                <div className="font-mono text-base font-bold text-white">
                  {op.score_toc} <span className="text-[9px] text-slate-500 font-sans font-normal">pts</span>
                </div>
                <div className={`text-[10px] font-mono mt-1 ${
                  op.meta_status.includes('CONGELADO') ? 'text-emerald-400 font-medium' :
                  op.meta_status.includes('BLOQUEO') || op.meta_status.includes('PARADA') ? 'text-rose-400 font-bold animate-pulse' :
                  op.meta_status.includes('Soporte') ? 'text-amber-400 animate-pulse' : 'text-slate-400'
                }`}>
                  {op.meta_status}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
