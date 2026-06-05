"use client";

import React, { useEffect } from 'react';
import { useTOCStore } from '@/store/useTOCStore';
import { supabase } from '@/lib/supabase';
import { BossPanel } from '@/components/BossPanel';
import { MonstersLeaderboard } from '@/components/MonstersLeaderboard';
import { AuditTerminal } from '@/components/AuditTerminal';

export default function Home() {
  const {
    isDemoMode,
    isKioskMode,
    showQualityModal,
    labReportNumber,
    haccpQuarantine,
    setDemoMode,
    setQualityModal,
    setLabReportNumber,
    releaseHaccpQuarantine,
    fetchData,
    fetchLogs,
    stopSimulation
  } = useTOCStore();

  // Initial local seed data for offline verification
  const localEquiposSeed = [
    { id: 1, nombre_equipo: 'Hornos (Drum)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: 72.0 },
    { id: 2, nombre_equipo: 'Preparación (Buffer)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: null },
    { id: 3, nombre_equipo: 'Empaque (Rope)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: null }
  ];

  // Setup connection checks and WebSocket listeners
  useEffect(() => {
    const checkConnection = async () => {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
      const isConfigured = supabaseUrl && !supabaseUrl.includes('your-project-id') && supabaseAnonKey && !supabaseAnonKey.includes('your-anon-public-key');

      if (!isConfigured) {
        setDemoMode(true);
        return;
      }

      try {
        const { error } = await supabase.from('equipos_toc').select('*').limit(1);
        if (error) throw error;
        
        setDemoMode(false);
        await fetchData();
        await fetchLogs();

        // Subscribe to real-time events on Supabase channels
        const changesChannel = supabase
          .channel('realtime-toc-changes')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'equipos_toc' }, () => {
            fetchData();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'desempeno_personal' }, () => {
            fetchData();
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'registro_auditoria' }, () => {
            fetchLogs();
          })
          .subscribe();

        return () => {
          supabase.removeChannel(changesChannel);
        };
      } catch (err) {
        console.warn('Realtime database connection failed, operating in local demo mode:', err);
        setDemoMode(true);
      }
    };

    checkConnection();

    return () => {
      stopSimulation(); // Auto-stop interval loop on unmount
    };
  }, []);

  // Handle Quality Override release authorization
  const onReleaseClick = async () => {
    const success = await releaseHaccpQuarantine(labReportNumber);
    if (!success) {
      alert('Debe ingresar un número de reporte de laboratorio clínico válido (trazabilidad FSMA).');
    }
  };

  // If in Kiosk Mode, render the fullscreen giant-screen layout exclusively
  if (isKioskMode) {
    return <MonstersLeaderboard />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 font-sans selection:bg-cyan-500/30">
      
      {/* Visual neon top glow styling */}
      <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent blur-[2px] pointer-events-none" />

      {/* Main dashboard header */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 pb-6 border-b border-slate-900 gap-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono tracking-[0.2em] text-cyan-400 uppercase px-2 py-0.5 rounded border border-cyan-500/20 bg-cyan-950/20">
              Andes Foods Plant
            </span>
            <span className={`text-[10px] font-mono tracking-wider px-2 py-0.5 rounded border ${
              isDemoMode 
                ? 'text-amber-500 border-amber-500/20 bg-amber-950/10' 
                : 'text-emerald-500 border-emerald-500/20 bg-emerald-950/10'
            }`}>
              {isDemoMode ? '⚡ MODO DEMO LOCAL' : '🌐 SUPABASE REALTIME'}
            </span>
          </div>
          <h1 className="text-3xl font-light tracking-tight mt-2 text-white">
            AndesFlow <span className="font-semibold text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.2)]">TOC</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-mono">Control de Restricciones & Tablero de Desempeño Operativo</p>
        </div>
      </header>

      {/* Two-column layout grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left column - Executive summaries and manual controls */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <BossPanel />
        </div>

        {/* Right column - Monsters Leaderboard & Live Terminal */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <MonstersLeaderboard />
          <AuditTerminal />
        </div>

      </div>

      {/* Quality Release Approval Modal (HACCP Override) */}
      {showQualityModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/85 backdrop-blur-sm z-50 p-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="text-lg font-light tracking-tight text-white mb-4">
              Liberación de Cuarentena <span className="font-semibold text-rose-500">HACCP</span>
            </h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Para desbloquear el Horno Deshidratador y reiniciar el flujo de producción, certifique las muestras ingresando el número de reporte clínico.
            </p>
            
            <div className="flex flex-col gap-4">
              <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">
                Número de Reporte de Laboratorio Clínico:
              </label>
              <input 
                type="text"
                placeholder="Ej: LAB-HACCP-2026-09"
                value={labReportNumber}
                onChange={(e) => setLabReportNumber(e.target.value)}
                className="px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors font-mono"
              />
              
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setQualityModal(false)}
                  className="flex-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-slate-400 uppercase tracking-wider transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={onReleaseClick}
                  className="flex-1 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs font-mono uppercase tracking-wider transition-all"
                >
                  Liberar Lote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pedagogical info banner */}
      <footer className="mt-16 pt-8 border-t border-slate-900 grid grid-cols-1 md:grid-cols-3 gap-6 text-slate-500 text-xs">
        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-cyan-400">
            🥁 The Drum (El Horno)
          </h4>
          <p className="leading-relaxed">
            El cuello de botella físico de la planta. El flujo financiero ($T$) neto de la planta se genera únicamente cuando los deshidratadores están operando.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-amber-400">
            🛟 The Buffer (El Inventario)
          </h4>
          <p className="leading-relaxed">
            Material acumulado antes de los hornos. Trabajar en exceso satura el buffer (semáforo Verde) y congela las puntuaciones locales para evitar sobreproducción.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-purple-400">
            🪢 The Rope (La Cuerda)
          </h4>
          <p className="leading-relaxed">
            Mecanismo de subordinación que frena las operaciones anteriores si el buffer está lleno. En alerta de desabastecimiento, empaque re-asigna operarios a ayudar (puntuación doble).
          </p>
        </div>
      </footer>
    </div>
  );
}
