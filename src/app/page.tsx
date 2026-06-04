"use client";

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { ScreamTank } from '@/components/ScreamTank';

interface EquipoTOC {
  id: number;
  nombre_equipo: string;
  estado_buffer: string;
  horas_autonomia: number;
  throughput_acumulado: number;
  temperatura: number | null;
}

interface Operador {
  id: number;
  nombre_operador: string;
  rol_piso: string;
  equipo_id: number;
  score_toc: number;
  meta_status: string;
}

interface AuditLog {
  id: number;
  timestamp: string;
  usuario: string;
  accion: string;
  detalles: string;
}

export default function AndesFlowDemo() {
  // Application Data States
  const [equipos, setEquipos] = useState<EquipoTOC[]>([]);
  const [operadores, setOperadores] = useState<Operador[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  // Simulation Controller States
  const [isSimulating, setIsSimulating] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [ovenTempInput, setOvenTempInput] = useState<number>(72.0);
  const [manualPrepSpeed, setManualPrepSpeed] = useState<number>(0.2); // Default preparation rate
  const [haccpQuarantine, setHaccpQuarantine] = useState(false);
  const [labReportNumber, setLabReportNumber] = useState('');
  const [showQualityModal, setShowQualityModal] = useState(false);
  
  // Refs
  const simInterval = useRef<NodeJS.Timeout | null>(null);
  const isSimulatingRef = useRef(isSimulating);
  const currentTempRef = useRef(ovenTempInput);
  const manualPrepSpeedRef = useRef(manualPrepSpeed);
  const haccpQuarantineRef = useRef(haccpQuarantine);
  
  // Keep refs in sync for interval callbacks
  useEffect(() => { isSimulatingRef.current = isSimulating; }, [isSimulating]);
  useEffect(() => { currentTempRef.current = ovenTempInput; }, [ovenTempInput]);
  useEffect(() => { manualPrepSpeedRef.current = manualPrepSpeed; }, [manualPrepSpeed]);
  useEffect(() => { haccpQuarantineRef.current = haccpQuarantine; }, [haccpQuarantine]);

  // Initial Seed Data for local Demo Mode fallback
  const localEquiposSeed: EquipoTOC[] = [
    { id: 1, nombre_equipo: 'Hornos (Drum)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: 72.0 },
    { id: 2, nombre_equipo: 'Preparación (Buffer)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: null },
    { id: 3, nombre_equipo: 'Empaque (Rope)', estado_buffer: 'AMARILLO', horas_autonomia: 4.0, throughput_acumulado: 0.0, temperatura: null }
  ];

  const localOperadoresSeed: Operador[] = [
    { id: 1, nombre_operador: 'Carlos Altamirano', rol_piso: 'Operador de Hornos', equipo_id: 1, score_toc: 120, meta_status: 'Uptime 100%' },
    { id: 2, nombre_operador: 'María Isabel Portero', rol_piso: 'Supervisor de Molienda', equipo_id: 2, score_toc: 95, meta_status: 'Sincronizado' },
    { id: 3, nombre_operador: 'Luis Chango', rol_piso: 'Estación de Sellado', equipo_id: 3, score_toc: 110, meta_status: 'Ritmo Óptimo' }
  ];

  const localAuditLogsSeed: AuditLog[] = [
    { id: 1, timestamp: new Date().toISOString(), usuario: 'Sistema', accion: 'INICIALIZACIÓN', detalles: 'Modo Demo local inicializado. Listo para operar.' }
  ];

  // Check connection to Supabase and set Mode
  useEffect(() => {
    const checkSupabaseConnection = async () => {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
      const isConfigured = supabaseUrl && !supabaseUrl.includes('your-project-id') && supabaseAnonKey && !supabaseAnonKey.includes('your-anon-public-key');

      if (!isConfigured) {
        console.log('Utilizando el Modo Demo local: Configuración de Supabase ausente o con marcadores de posición.');
        setIsDemoMode(true);
        setEquipos(localEquiposSeed);
        setOperadores(localOperadoresSeed);
        setAuditLogs(localAuditLogsSeed);
        return;
      }

      try {
        // Test query
        const { data, error } = await supabase.from('equipos_toc').select('*').limit(1);
        if (error) {
          throw error;
        }
        setIsDemoMode(false);
        fetchData();
        fetchLogs();
        setupWebSocketChannels();
      } catch (err) {
        console.error('Error al conectar con Supabase, cayendo en Modo Demo:', err);
        setIsDemoMode(true);
        setEquipos(localEquiposSeed);
        setOperadores(localOperadoresSeed);
        setAuditLogs(localAuditLogsSeed);
      }
    };

    checkSupabaseConnection();

    return () => {
      if (simInterval.current) clearInterval(simInterval.current);
    };
  }, []);

  // Fetch data from database
  const fetchData = async () => {
    const { data: eqData } = await supabase.from('equipos_toc').select('*').order('id');
    const { data: opData } = await supabase.from('desempeno_personal').select('*').order('score_toc', { ascending: false });
    if (eqData && eqData.length > 0) {
      setEquipos(eqData);
      const oven = eqData.find(e => e.id === 1);
      if (oven) {
        setOvenTempInput(Number(oven.temperatura ?? 72.0));
      }
    }
    if (opData && opData.length > 0) setOperadores(opData);
  };

  const fetchLogs = async () => {
    const { data: logData } = await supabase.from('registro_auditoria').select('*').order('id', { ascending: false }).limit(20);
    if (logData) setAuditLogs(logData);
  };

  // Setup Realtime subscriptions
  const setupWebSocketChannels = () => {
    const tableChannel = supabase
      .channel('realtime-db-changes')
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
      supabase.removeChannel(tableChannel);
    };
  };

  // Log function helper
  const addLogEntry = async (accion: string, detalles: string, usuario = 'Supervisor Planta') => {
    const timestamp = new Date().toISOString();
    
    if (isDemoMode) {
      setAuditLogs(prev => [
        { id: Date.now() + Math.random(), timestamp, usuario, accion, detalles },
        ...prev
      ]);
    } else {
      await supabase.from('registro_auditoria').insert({
        usuario,
        accion,
        detalles
      });
    }
  };

  // Quality Quarantine Override Release handler
  const handleQualityRelease = async () => {
    if (!labReportNumber.trim()) {
      alert('Debe ingresar un número de reporte de laboratorio clínico válido (trazabilidad FSMA).');
      return;
    }

    setHaccpQuarantine(false);
    setShowQualityModal(false);
    
    const details = `Liberación de cuarentena aprobada. Reporte Lab ID: ${labReportNumber}. Temperatura re-establecida conforme.`;
    await addLogEntry('QUALITY_RELEASE', details, 'Administrador Calidad');
    
    if (isDemoMode) {
      setEquipos(prev => prev.map(eq => eq.id === 1 ? { ...eq, temperatura: 72.0 } : eq));
      setOvenTempInput(72.0);
    } else {
      await supabase.from('equipos_toc').update({ temperatura: 72.0 }).eq('id', 1);
    }
    setLabReportNumber('');
  };

  // Toggle Plant Simulation
  const toggleSimulation = async () => {
    if (isSimulating) {
      if (simInterval.current) clearInterval(simInterval.current);
      setIsSimulating(false);
      await addLogEntry('PARADA_PLANTA', 'Simulación detenida por el operador jefe.');
    } else {
      setIsSimulating(true);
      await addLogEntry('ARRANQUE_PLANTA', 'Simulación de producción en marcha.');

      simInterval.current = setInterval(async () => {
        let currentEquiposList: EquipoTOC[] = [];
        let currentOperadoresList: Operador[] = [];

        // 1. Fetch current statuses
        if (isDemoMode) {
          setEquipos(prevEq => {
            currentEquiposList = JSON.parse(JSON.stringify(prevEq));
            return prevEq;
          });
          setOperadores(prevOp => {
            currentOperadoresList = JSON.parse(JSON.stringify(prevOp));
            return prevOp;
          });
        } else {
          const { data: eqData } = await supabase.from('equipos_toc').select('*').order('id');
          const { data: opData } = await supabase.from('desempeno_personal').select('*');
          if (eqData && opData) {
            currentEquiposList = eqData;
            currentOperadoresList = opData;
          }
        }

        // Wait to ensure lists are loaded
        if (currentEquiposList.length === 0 || currentOperadoresList.length === 0) return;

        const horno = currentEquiposList.find(e => e.id === 1)!;
        
        // 2. HACCP Temperature logic
        // Auto fluctuate temperature around currentTempRef
        let currentTemp = currentTempRef.current;
        
        // If simulation is running and user isn't actively sliding, do small random drift
        if (Math.random() > 0.6) {
          const drift = (Math.random() - 0.5) * 1.5; // Drift of -0.75 to +0.75
          currentTemp = Math.round((currentTemp + drift) * 10) / 10;
          setOvenTempInput(currentTemp);
        }

        let isTempCritical = currentTemp < 68.0;
        let isHaccpTriggered = haccpQuarantineRef.current;

        // Auto trigger quarantine if temperature drops below 68.0
        if (isTempCritical && !isHaccpTriggered) {
          isHaccpTriggered = true;
          setHaccpQuarantine(true);
          await addLogEntry(
            'HACCP_QUARANTINE', 
            `[INOCUIDAD] Temperatura de horno cayó a ${currentTemp}°C (< 68°C). ¡LOTE EN CUARENTENA BLOQUEADO!`, 
            'Sensor Automático PLC'
          );
        }

        // 3. Drum-Buffer-Rope Logic
        let nuevasHorasBuffer = Number(horno.horas_autonomia);
        
        // If not locked by HACCP Quarantine, horno runs and consumes material
        if (!isHaccpTriggered) {
          nuevasHorasBuffer -= 0.2; // Oven consumes 0.2 hrs of raw inventory
        }

        // Preparation (Buffer) feeds inventory
        // Add manualPrepSpeed value in each cycle
        nuevasHorasBuffer += manualPrepSpeedRef.current;

        // Keep buffer limits
        if (nuevasHorasBuffer < 0) nuevasHorasBuffer = 0;
        if (nuevasHorasBuffer > 8.0) nuevasHorasBuffer = 8.0;

        // 4. Determine Buffer Status semaphores
        let nuevoEstadoBuffer = 'AMARILLO';
        if (nuevasHorasBuffer >= 6.0) nuevoEstadoBuffer = 'VERDE'; // Overproduction (WIP Block)
        if (nuevasHorasBuffer <= 2.0) nuevoEstadoBuffer = 'ROJO';   // Idle risk / Critical starvation

        // Check if buffer state changed to log it
        if (nuevoEstadoBuffer !== horno.estado_buffer) {
          await addLogEntry(
            'TRANSICIÓN_BUFFER', 
            `Nivel de Buffer cambió a zona ${nuevoEstadoBuffer} (${nuevasHorasBuffer.toFixed(1)} hrs de autonomía).`
          );
        }

        // 5. Financial Throughput calculation
        // Oven makes money only if active, NOT in HACCP quarantine, and buffer NOT dry (ROJO)
        const isOvenActive = !isHaccpTriggered && nuevoEstadoBuffer !== 'ROJO';
        const incrementoT = isOvenActive ? Math.floor(Math.random() * 30) + 45 : 0; // $45.00 to $75.00
        const nuevoT = Number(horno.throughput_acumulado) + incrementoT;

        // 6. Update Equipments
        if (isDemoMode) {
          setEquipos(prev => prev.map(eq => eq.id === 1 ? {
            ...eq,
            horas_autonomia: Number(nuevasHorasBuffer.toFixed(1)),
            estado_buffer: nuevoEstadoBuffer,
            throughput_acumulado: nuevoT,
            temperatura: currentTemp
          } : eq));
        } else {
          await supabase.from('equipos_toc').update({
            horas_autonomia: Number(nuevasHorasBuffer.toFixed(1)),
            estado_buffer: nuevoEstadoBuffer,
            throughput_acumulado: nuevoT,
            temperatura: currentTemp
          }).eq('id', 1);
        }

        // 7. Update Employee Scores
        const updatedOperadores = currentOperadoresList.map(op => {
          let score = op.score_toc;
          let status = op.meta_status;

          if (op.equipo_id === 1) { // Oven (Drum) Operators
            if (isHaccpTriggered) {
              status = '🚨 BLOQUEO HACCP: LOTE DETENIDO';
            } else if (nuevoEstadoBuffer === 'ROJO') {
              status = '❌ RESTRICCIÓN PARADA: VACÍO';
            } else {
              score += 10;
              status = 'Uptime 100%';
            }
          } 
          else if (op.equipo_id === 2) { // Preparation (Buffer) Operators
            if (isHaccpTriggered) {
              status = '⚠️ PARADA POR INOCUIDAD';
            } else if (nuevoEstadoBuffer === 'AMARILLO') {
              score += 15; // Balanced load reward
              status = 'Sincronizado';
            } else if (nuevoEstadoBuffer === 'VERDE') {
              // TOC penalty: overproduction freezes score progression
              status = '🛑 CONGELADO - Exceso WIP';
            } else {
              score += 5; // Support work
              status = 'Soporte de Emergencia';
            }
          } 
          else if (op.equipo_id === 3) { // Packing (Rope) Operators
            if (nuevoEstadoBuffer === 'ROJO') {
              // 2x points to assist critical depletion
              score += 16;
              status = '⚡ Soporte de Emergencia (2x)';
            } else {
              score += 8;
              status = 'Ritmo Óptimo';
            }
          }

          return { ...op, score_toc: score, meta_status: status };
        });

        // Push Operator Scores
        if (isDemoMode) {
          setOperadores(updatedOperadores.sort((a, b) => b.score_toc - a.score_toc));
        } else {
          for (const op of updatedOperadores) {
            await supabase.from('desempeno_personal').update({
              score_toc: op.score_toc,
              meta_status: op.meta_status
            }).eq('id', op.id);
          }
        }

      }, 2000);
    }
  };

  // Helper trigger buttons for demo control
  const triggerManualDump = async () => {
    // Quickly inject raw materials to test overproduction limits
    await addLogEntry('MANUAL_FEED', 'Sobrecarga de materia prima inducida por el supervisor (+3.0h).');
    if (isDemoMode) {
      setEquipos(prev => prev.map(eq => eq.id === 1 ? {
        ...eq,
        horas_autonomia: Math.min(Number(eq.horas_autonomia) + 3.0, 8.0)
      } : eq));
    } else {
      const { data } = await supabase.from('equipos_toc').select('horas_autonomia').eq('id', 1).single();
      if (data) {
        const val = Math.min(Number(data.horas_autonomia) + 3.0, 8.0);
        await supabase.from('equipos_toc').update({ horas_autonomia: val }).eq('id', 1);
      }
    }
  };

  const triggerManualDepletion = async () => {
    // Deplete inventory to force a starvation alert (ROJO)
    await addLogEntry('MANUAL_DRAIN', 'Purga manual del buffer forzada por el supervisor (-3.0h).');
    if (isDemoMode) {
      setEquipos(prev => prev.map(eq => eq.id === 1 ? {
        ...eq,
        horas_autonomia: Math.max(Number(eq.horas_autonomia) - 3.0, 0)
      } : eq));
    } else {
      const { data } = await supabase.from('equipos_toc').select('horas_autonomia').eq('id', 1).single();
      if (data) {
        const val = Math.max(Number(data.horas_autonomia) - 3.0, 0);
        await supabase.from('equipos_toc').update({ horas_autonomia: val }).eq('id', 1);
      }
    }
  };

  const clearAuditLogs = async () => {
    if (isDemoMode) {
      setAuditLogs([]);
    } else {
      await supabase.from('registro_auditoria').delete().neq('id', 0);
      setAuditLogs([]);
    }
    await addLogEntry('LIMPIEZA_LOGS', 'El historial del terminal de auditoría fue limpiado.');
  };

  // Calculated getters
  const hornoData = equipos.find(eq => eq.id === 1);
  const prepData = equipos.find(eq => eq.id === 2);
  const throughputTotal = hornoData ? Number(hornoData.throughput_acumulado) : 0.00;
  const isOvenStopped = haccpQuarantine || (hornoData ? hornoData.estado_buffer === 'ROJO' : false);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-8 font-sans selection:bg-cyan-500/30">
      
      {/* Decorative Neon top glow */}
      <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent blur-[2px]" />

      {/* Header section with modern luxury brand style */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 pb-6 border-b border-slate-900 gap-6">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono tracking-[0.2em] text-cyan-500 uppercase px-2 py-0.5 rounded border border-cyan-500/20 bg-cyan-950/20">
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
          <p className="text-xs text-slate-500 mt-1">Control Estratégico Drum-Buffer-Rope para la Planta de Ambato</p>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={toggleSimulation}
            className={`px-5 py-3 rounded-xl font-mono text-xs uppercase tracking-wider transition-all duration-300 shadow-md ${
              isSimulating 
                ? 'bg-rose-950/40 text-rose-400 border border-rose-800 shadow-rose-950/30 animate-pulse' 
                : 'bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 hover:shadow-cyan-500/20'
            }`}
          >
            {isSimulating ? 'Detener Planta' : 'Iniciar Simulación de Planta'}
          </button>
        </div>
      </header>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* COLUMN LEFT (CONTROL PANEL, METRICS & OVEN GAUGE) - Span 5 */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">Panel Directivo</h2>
          
          {/* Main Throughput (T) Financial Tracker Card */}
          <div className="p-8 bg-slate-900/30 border border-slate-900/80 backdrop-blur-md rounded-2xl relative overflow-hidden group shadow-2xl">
            <div className={`absolute left-0 top-0 w-[3px] h-full transition-colors duration-500 ${
              haccpQuarantine ? 'bg-red-500 animate-pulse' : 'bg-cyan-500'
            }`} />
            
            <div className="flex justify-between items-start">
              <span className="text-xs uppercase font-sans text-slate-400 tracking-wider">
                Throughput Acumulado de Planta ($T$)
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
              Ingresos reales de flujo menos costos directos variables. Subordinado por la velocidad del cuello de botella.
            </p>
          </div>

          {/* Critical KPI Grid */}
          {hornoData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Buffer Health zone */}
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

              {/* Constraint Status (Hornos) */}
              <div className="p-5 bg-slate-900/20 border border-slate-900 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Estado de Restricción</span>
                <div className="mt-2">
                  {haccpQuarantine ? (
                    <div className="text-sm font-sans font-bold text-red-500 animate-pulse">
                      🚨 CUARENTENA HACCP
                    </div>
                  ) : hornoData.estado_buffer === 'ROJO' ? (
                    <div className="text-sm font-sans font-bold text-rose-400 animate-pulse">
                      🛑 DETENIDO POR VACÍO
                    </div>
                  ) : (
                    <div className="text-sm font-sans font-bold text-cyan-400 flex items-center gap-1.5">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                      </span>
                      MAXIMIZANDO FLUJO
                    </div>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1 font-mono">
                  Horno principal (Drum)
                </div>
              </div>
            </div>
          )}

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

            {/* Slider to manipulate temperature manually for visual testing */}
            <div className="flex flex-col gap-2 mt-2">
              <div className="flex justify-between items-baseline">
                <span className="text-xs text-slate-500">Simulador de Temperatura Horno:</span>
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
                onChange={(e) => setOvenTempInput(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-[9px] text-slate-600 font-mono">
                <span>64.0°C (Crítico)</span>
                <span className="text-rose-500 font-bold">Límite HACCP: 68.0°C</span>
                <span>78.0°C (Ideal)</span>
              </div>
            </div>

            {/* HACCP Quarantine Trigger Alert Card */}
            {haccpQuarantine && (
              <div className="p-4 bg-rose-950/20 border border-rose-900/40 rounded-xl flex flex-col gap-3">
                <p className="text-xs text-rose-400 leading-relaxed font-sans">
                  <strong>⚠️ Bloqueo Biológico Activo:</strong> La temperatura cayó por debajo de 68.0°C. La producción del Horno se ha bloqueado y el Throughput se congeló.
                </p>
                <button
                  onClick={() => setShowQualityModal(true)}
                  className="px-4 py-2 bg-rose-900/40 hover:bg-rose-900/60 text-rose-200 border border-rose-800/60 rounded-lg text-xs font-mono uppercase tracking-wider transition-all"
                >
                  Autorizar Desbloqueo Calidad
                </button>
              </div>
            )}
          </div>

          {/* Interactive ScreamTank cylinder utilization display */}
          {hornoData && (
            <ScreamTank 
              level={haccpQuarantine ? 0 : (Number(hornoData.horas_autonomia) / 8.0) * 100} 
              isStopped={isOvenStopped}
              throughputPerHour={isOvenStopped ? 0.0 : 35}
            />
          )}
        </div>

        {/* COLUMN RIGHT (LEADERBOARD & TERMINAL OPERATIONAL AUDIT) - Span 7 */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Active Operator Leaderboard Section */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">
              Ranking de Desempeño Gamificado (TOC / DBR)
            </h2>
            
            <div className="bg-slate-900/20 border border-slate-900/80 rounded-2xl p-6 flex flex-col gap-4 shadow-2xl">
              {operadores.map((op, idx) => {
                const bufferStatus = hornoData?.estado_buffer;
                const isPenalized = op.equipo_id === 2 && bufferStatus === 'VERDE';

                // Assign Rank icons
                let rankIcon = <span className="font-mono text-slate-600">{idx + 1}</span>;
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
                      
                      {/* Operator Avatar (Styled circle initials) */}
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
                            <span className="text-[8px] font-mono px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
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
                        op.meta_status.includes('BLOQUEO') || op.meta_status.includes('PARADA') ? 'text-rose-400 font-bold' :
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

          {/* Plant Supervisor Controls (Manual Overrides for TOC scenarios) */}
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

            {/* Preparation Speed control slider */}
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
                onChange={(e) => setManualPrepSpeed(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-[9px] text-slate-600 font-mono">
                <span>0.0h (Apagado)</span>
                <span>0.2h (Equilibrado)</span>
                <span className="text-emerald-500 font-bold">0.6h (Exceso WIP)</span>
              </div>
            </div>
          </div>

          {/* Operational Terminal Audit logs */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">
                Terminal de Auditoría Operacional (HACCP / logs)
              </h2>
              <button 
                onClick={clearAuditLogs}
                className="text-[10px] font-mono text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-wider"
              >
                Limpiar Terminal
              </button>
            </div>
            
            <div className="bg-slate-950/80 border border-slate-900 rounded-2xl p-4 font-mono text-xs text-slate-400 max-h-60 overflow-y-auto flex flex-col gap-2 shadow-inner shadow-black">
              {auditLogs.length === 0 ? (
                <div className="text-slate-600 italic text-center py-4">No hay logs en la sesión actual.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="pb-2 border-b border-slate-900/60 last:border-b-0">
                    <span className="text-slate-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                    <span className={`font-semibold ${
                      log.accion.includes('QUARANTINE') ? 'text-red-500' :
                      log.accion.includes('RELEASE') ? 'text-emerald-400' :
                      log.accion.includes('ARRANQUE') ? 'text-cyan-400' :
                      log.accion.includes('TRANSICIÓN') ? 'text-amber-400' : 'text-slate-400'
                    }`}>
                      {log.accion}
                    </span>{' '}
                    <span className="text-slate-500">by {log.usuario}:</span>{' '}
                    <span className="text-slate-300">{log.detalles}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Quality Release Laboratory Report Authorization Modal (HACCP) */}
      {showQualityModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm z-50 p-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl relative">
            <h3 className="text-lg font-light tracking-tight text-white mb-4">
              Liberación de Cuarentena <span className="font-semibold text-rose-500">HACCP</span>
            </h3>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Para desbloquear el Horno Deshidratador y restablecer el flujo, debe certificar que las muestras del lote cumplen con los parámetros microbiológicos requeridos.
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
                className="px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500 transition-colors"
              />
              
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setShowQualityModal(false)}
                  className="flex-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-mono text-slate-400 uppercase tracking-wider transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleQualityRelease}
                  className="flex-1 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg text-xs font-mono uppercase tracking-wider transition-all"
                >
                  Liberar Lote
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DBR Theory Explanation Footer Banner */}
      <footer className="mt-16 pt-8 border-t border-slate-900 grid grid-cols-1 md:grid-cols-3 gap-6 text-slate-500 text-xs">
        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-cyan-400">
            🥁 The Drum (El Horno)
          </h4>
          <p className="leading-relaxed">
            Representa el cuello de botella físico de la planta. El throughput económico neto de Andes Foods se produce únicamente cuando los deshidratadores están activos. El ritmo de toda la fábrica se subordina a esta restricción.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-amber-400">
            🛟 The Buffer (El Inventario)
          </h4>
          <p className="leading-relaxed">
            Amortiguador de tiempo (materia prima acumulada antes de los hornos). Mantiene el cuello de botella alimentado. Trabajar en exceso satura el buffer (semáforo Verde), lo cual penaliza la productividad local por ser destructiva.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/10 border border-slate-900">
          <h4 className="font-mono text-slate-300 font-semibold mb-2 uppercase text-[10px] tracking-widest text-purple-400">
            🪢 The Rope (La Cuerda)
          </h4>
          <p className="leading-relaxed">
            Mecanismo de comunicación que frena la liberación de materias primas si el buffer está lleno, subordinando el arranque. En desabastecimiento (semáforo Rojo), la empaquetadora re-asigna personal para alimentar la restricción.
          </p>
        </div>
      </footer>
    </div>
  );
}
