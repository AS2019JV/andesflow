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
}

interface Operador {
  id: number;
  nombre_operador: string;
  rol_piso: string;
  equipo_id: number;
  score_toc: number;
  meta_status: string;
}

export default function AndesFlowDemo() {
  const [equipos, setEquipos] = useState<EquipoTOC[]>([]);
  const [operadores, setOperadores] = useState<Operador[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const simInterval = useRef<NodeJS.Timeout | null>(null);

  // 1. Carga Inicial de Datos desde Supabase
  const fetchData = async () => {
    const { data: eqData } = await supabase.from('equipos_toc').select('*').order('id');
    const { data: opData } = await supabase.from('desempeno_personal').select('*').order('score_toc', { ascending: false });
    if (eqData) setEquipos(eqData);
    if (opData) setOperadores(opData);
  };

  useEffect(() => {
    fetchData();

    // 2. Conexión a Canales WebSocket en Tiempo Real de Supabase
    const equiposChannel = supabase
      .channel('realtime-equipos')
      .on('postgres_changes', { event: '*', filter: 'id=eq.1', schema: 'public', table: 'equipos_toc' }, fetchData)
      .on('postgres_changes', { event: '*', filter: 'id=eq.2', schema: 'public', table: 'equipos_toc' }, fetchData)
      .on('postgres_changes', { event: '*', filter: 'id=eq.3', schema: 'public', table: 'equipos_toc' }, fetchData)
      .subscribe();

    const operadoresChannel = supabase
      .channel('realtime-operadores')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'desempeno_personal' }, fetchData)
      .subscribe();

    return () => {
      supabase.removeChannel(equiposChannel);
      supabase.removeChannel(operadoresChannel);
      if (simInterval.current) clearInterval(simInterval.current);
    };
  }, []);

  // 3. Motor de la Simulación Local (Lógica de Regras TOC de Andes Foods)
  const toggleSimulation = () => {
    if (isSimulating) {
      if (simInterval.current) clearInterval(simInterval.current);
      setIsSimulating(false);
    } else {
      setIsSimulating(true);
      
      simInterval.current = setInterval(async () => {
        // Consultar estado actual in-situ para mutación lógica precisa
        const { data: currentEquipos } = await supabase.from('equipos_toc').select('*').order('id');
        const { data: currentOperadores } = await supabase.from('desempeno_personal').select('*');
        if (!currentEquipos || !currentOperadores) return;

        const horno = currentEquipos[0];
        const preparacion = currentEquipos[1];

        // Regla TOC: El Horno consume inventario del buffer constantemente
        let nuevasHorasBuffer = Number(horno.horas_autonomia) - 0.2;
        // Inyección variable del equipo de Preparación
        const velocidadPrep = Math.random() > 0.4 ? 0.4 : 0.1; 
        nuevasHorasBuffer += velocidadPrep;

        // Determinar estado analítico del semáforo de amortiguador
        let nuevoEstadoBuffer = 'AMARILLO';
        if (nuevasHorasBuffer >= 6.0) nuevoEstadoBuffer = 'VERDE'; // Alerta de sobreproducción (Exceso WIP)
        if (nuevasHorasBuffer <= 2.0) nuevoEstadoBuffer = 'ROJO';   // Alerta crítica de desabastecimiento

        // Protección de límites operativos
        if (nuevasHorasBuffer < 0) nuevasHorasBuffer = 0;
        if (nuevasHorasBuffer > 8.0) nuevasHorasBuffer = 8.0;

        // Incremento financiero del Throughput acumulado del Horno
        const incrementoT = nuevoEstadoBuffer === 'ROJO' ? 0 : Math.floor(Math.random() * 45) + 30;
        const nuevoT = Number(horno.throughput_acumulado) + incrementoT;

        // Actualizar Tabla de Equipos
        await supabase.from('equipos_toc').update({
            horas_autonomia: nuevasHorasBuffer,
            estado_buffer: nuevoEstadoBuffer,
            throughput_acumulado: nuevoT
        }).eq('id', 1);

        // Actualizar Scores de Empleados según su Rol y la Salud del Buffer
        for (const op of currentOperadores) {
          let nuevoScore = op.score_toc;
          let nuevoStatus = op.meta_status;

          if (op.equipo_id === 1) { // Lógica del Drum (Hornos)
            if (nuevoEstadoBuffer !== 'ROJO') {
              nuevoScore += 10;
              nuevoStatus = 'Uptime 100%';
            } else {
              nuevoStatus = 'RESTRICCIÓN PARADA';
            }
          } 
          else if (op.equipo_id === 2) { // Lógica del Buffer (Preparación)
            if (nuevoEstadoBuffer === 'AMARILLO') {
              nuevoScore += 15; // Máximo premio por mantener el balance ideal
              nuevoStatus = 'Sincronizado';
            } else if (nuevoEstadoBuffer === 'VERDE') {
              // PENALIZACIÓN TOC: El score se congela por generar sobreproducción destructiva
              nuevoStatus = 'CONGELADO - Exceso de WIP';
            } else {
              nuevoScore += 5;
              nuevoStatus = 'Soporte de Emergencia';
            }
          }
          else if (op.equipo_id === 3) { // Lógica del Rope (Empaque)
            nuevoScore += nuevoEstadoBuffer === 'ROJO' ? 2 : 8;
            nuevoStatus = nuevoEstadoBuffer === 'ROJO' ? 'Espera de Flujo' : 'Ritmo Óptimo';
          }

          await supabase.from('desempeno_personal').update({
            score_toc: nuevoScore,
            meta_status: nuevoStatus
          }).eq('id', op.id);
        }

      }, 2000);
    }
  };

  const hornoData = equipos[0];
  const throughputTotal = equipos.reduce((acc, eq) => acc + Number(eq.throughput_acumulado), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8 font-sans selection:bg-cyan-500/30">
      
      {/* Cabecera Estilo Corporativo Tech-Luxury */}
      <header className="flex justify-between items-center mb-12 pb-6 border-b border-slate-900">
        <div>
          <span className="text-xs font-mono tracking-widest text-cyan-500 uppercase">Andes Foods Planta</span>
          <h1 className="text-3xl font-light tracking-tight mt-1 text-white">AndesFlow <span className="font-semibold text-cyan-400">TOC</span></h1>
        </div>
        
        <button 
          onClick={toggleSimulation}
          className={`px-6 py-3 rounded-xl font-mono text-xs uppercase tracking-wider transition-all duration-300 shadow-lg ${
            isSimulating 
              ? 'bg-rose-950 text-rose-400 border border-rose-800 shadow-rose-950/40 animate-pulse' 
              : 'bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 shadow-cyan-500/10'
          }`}
        >
          {isSimulating ? 'Detener Planta' : 'Iniciar Simulación de Planta'}
        </button>
      </header>

      {/* Cuadrícula Principal Simétrica */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* PANEL DEL JEFE (CONTROLES Y MÉTRICAS) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">Panel de Control Directivo</h2>
          
          {/* Mapeador de Dinero Real (Throughput Financiero) */}
          <div className="p-8 bg-slate-900/30 border border-slate-900 backdrop-blur-md rounded-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500" />
            <span className="text-xs uppercase font-sans text-slate-400 tracking-wider block">Throughput de Planta Generado ($T$)</span>
            <div className="font-mono text-5xl font-bold text-white mt-4 tracking-tight">
              ${throughputTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-500 mt-2">Valor financiero neto liberado libre de costos totalmente variables.</p>
          </div>

          {/* Estado de la Restricción y el Amortiguador */}
          {hornoData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 bg-slate-900/20 border border-slate-900 rounded-xl">
                <span className="text-[11px] text-slate-500 uppercase block tracking-wider">Estado del Buffer</span>
                <div className={`text-lg font-mono font-bold mt-2 ${
                  hornoData.estado_buffer === 'VERDE' ? 'text-emerald-400' :
                  hornoData.estado_buffer === 'ROJO' ? 'text-rose-500' : 'text-amber-400'
                }`}>
                  {hornoData.estado_buffer} ({hornoData.horas_autonomia}h)
                </div>
              </div>
              <div className="p-5 bg-slate-900/20 border border-slate-900 rounded-xl">
                <span className="text-[11px] text-slate-500 uppercase block tracking-wider">Status Restricción</span>
                <div className={`text-lg font-sans font-medium mt-2 ${hornoData.estado_buffer === 'ROJO' ? 'text-rose-400 animate-pulse' : 'text-cyan-400'}`}>
                  {hornoData.estado_buffer === 'ROJO' ? '🚨 BLOQUEADO POR VACÍO' : '⚡ RENDIMIENTO MÁXIMO'}
                </div>
              </div>
            </div>
          )}

          {/* Gráfico del Cilindro */}
          {hornoData && (
            <ScreamTank 
              level={(Number(hornoData.horas_autonomia) / 8.0) * 100} 
              isStopped={hornoData.estado_buffer === 'ROJO'}
              throughputPerHour={hornoData.estado_buffer === 'ROJO' ? 0 : 35}
            />
          )}
        </div>

        {/* LEADERBOARD DE LOS EMPLEADOS (ESTILO MONSTERS INC.) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-2">Tablero de Desempeño Operativo</h2>
          
          <div className="bg-slate-900/20 border border-slate-900/60 rounded-2xl p-6 flex flex-col gap-4">
            {operadores.map((op, idx) => {
              // Buscar el estado del buffer asociado a su equipo
              const bufferStatus = equipos.find(e => e.id === op.equipo_id)?.estado_buffer;
              const isPenalized = op.equipo_id === 2 && bufferStatus === 'VERDE';

              return (
                <div 
                  key={op.id} 
                  className={`flex items-center justify-between p-4 rounded-xl transition-all border ${
                    isPenalized 
                      ? 'bg-emerald-950/10 border-emerald-900/40 opacity-70' 
                      : 'bg-slate-900/40 border-slate-900 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Posición del Ranking */}
                    <span className="font-mono text-sm font-bold text-slate-600 w-4">{idx + 1}</span>
                    <div>
                      <div className="font-medium text-slate-200 flex items-center gap-2">
                        {op.nombre_operador}
                        {isPenalized && (
                          <span className="text-[9px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded">
                            SOBREPRODUCCIÓN TOC
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">{op.rol_piso}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    {/* Puntaje Gamificado */}
                    <div className="font-mono text-lg font-bold text-white">{op.score_toc} <span className="text-[10px] text-slate-500 font-sans font-normal">pts</span></div>
                    <div className={`text-[11px] font-sans mt-0.5 ${
                      op.meta_status.includes('CONGELADO') ? 'text-emerald-400 font-medium' :
                      op.meta_status.includes('PARADA') ? 'text-rose-400 font-bold' : 'text-slate-400'
                    }`}>
                      {op.meta_status}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Explicación Pedagógica Breve de TOC para el Piso de Planta */}
          <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl">
            <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
              * <strong className="text-slate-400">Regla del Juego AndesFlow:</strong> El personal de Preparación solo acumula puntos si mantiene el semáforo en <span className="text-amber-400 font-semibold">Amarillo (Ideal)</span>. Si aceleran demasiado y saturan el stock en <span className="text-emerald-400 font-semibold">Verde (Sobreproducción)</span>, sus marcadores se congelan automáticamente para evitar desperdicio de materia prima y colapso de piso.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}

// /app/page.tsx