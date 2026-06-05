import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

export interface EquipoTOC {
  id: number;
  nombre_equipo: string;
  estado_buffer: string;
  horas_autonomia: number;
  throughput_acumulado: number;
  temperatura: number | null;
}

export interface Operador {
  id: number;
  nombre_operador: string;
  rol_piso: string;
  equipo_id: number;
  score_toc: number;
  meta_status: string;
}

export interface AuditLog {
  id: number;
  timestamp: string;
  usuario: string;
  accion: string;
  detalles: string;
}

interface TOCStoreState {
  equipos: EquipoTOC[];
  operadores: Operador[];
  auditLogs: AuditLog[];
  isSimulating: boolean;
  isDemoMode: boolean;
  ovenTempInput: number;
  manualPrepSpeed: number;
  haccpQuarantine: boolean;
  labReportNumber: string;
  showQualityModal: boolean;
  isKioskMode: boolean; // Giant Screen optimization mode
  
  // Actions
  setDemoMode: (val: boolean) => void;
  setKioskMode: (val: boolean) => void;
  setQualityModal: (val: boolean) => void;
  setLabReportNumber: (val: string) => void;
  updateTemp: (temp: number) => void;
  updatePrepSpeed: (speed: number) => void;
  
  fetchData: () => Promise<void>;
  fetchLogs: () => Promise<void>;
  addLogEntry: (accion: string, detalles: string, usuario?: string) => Promise<void>;
  clearAuditLogs: () => Promise<void>;
  triggerManualDump: () => Promise<void>;
  triggerManualDepletion: () => Promise<void>;
  releaseHaccpQuarantine: (reportNumber: string) => Promise<boolean>;
  startSimulation: () => void;
  stopSimulation: () => void;
  stepSimulation: () => Promise<void>;
}

// Module-level interval variable to prevent React re-render collisions
let simulationInterval: NodeJS.Timeout | null = null;

// Initial local seed data for fallback / Demo Mode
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

export const useTOCStore = create<TOCStoreState>((set, get) => ({
  equipos: localEquiposSeed,
  operadores: localOperadoresSeed,
  auditLogs: localAuditLogsSeed,
  isSimulating: false,
  isDemoMode: true,
  ovenTempInput: 72.0,
  manualPrepSpeed: 0.2,
  haccpQuarantine: false,
  labReportNumber: '',
  showQualityModal: false,
  isKioskMode: false,

  setDemoMode: (val) => set({ isDemoMode: val }),
  setKioskMode: (val) => set({ isKioskMode: val }),
  setQualityModal: (val) => set({ showQualityModal: val }),
  setLabReportNumber: (val) => set({ labReportNumber: val }),
  
  updateTemp: (temp) => {
    set({ ovenTempInput: temp });
    // In Supabase mode, update it immediately in database if not simulating
    const { isDemoMode, isSimulating } = get();
    if (!isDemoMode && !isSimulating) {
      supabase.from('equipos_toc').update({ temperatura: temp }).eq('id', 1).then();
    }
  },

  updatePrepSpeed: (speed) => set({ manualPrepSpeed: speed }),

  fetchData: async () => {
    const { isDemoMode } = get();
    if (isDemoMode) return;

    const { data: eqData } = await supabase.from('equipos_toc').select('*').order('id');
    const { data: opData } = await supabase.from('desempeno_personal').select('*').order('score_toc', { ascending: false });

    if (eqData && eqData.length > 0) {
      set({ equipos: eqData });
      const oven = eqData.find(e => e.id === 1);
      if (oven && oven.temperatura !== null) {
        set({ ovenTempInput: Number(oven.temperatura) });
      }
    }
    if (opData && opData.length > 0) {
      set({ operadores: opData });
    }
  },

  fetchLogs: async () => {
    const { isDemoMode } = get();
    if (isDemoMode) return;

    const { data: logData } = await supabase.from('registro_auditoria').select('*').order('id', { ascending: false }).limit(20);
    if (logData) {
      set({ auditLogs: logData });
    }
  },

  addLogEntry: async (accion, detalles, usuario = 'Supervisor Planta') => {
    const { isDemoMode } = get();
    const timestamp = new Date().toISOString();

    if (isDemoMode) {
      set((state) => ({
        auditLogs: [
          { id: Date.now() + Math.random(), timestamp, usuario, accion, detalles },
          ...state.auditLogs
        ]
      }));
    } else {
      await supabase.from('registro_auditoria').insert({ usuario, accion, detalles });
      // WebSocket will push the updates to reload logs
    }
  },

  clearAuditLogs: async () => {
    const { isDemoMode } = get();
    if (isDemoMode) {
      set({ auditLogs: [] });
    } else {
      await supabase.from('registro_auditoria').delete().neq('id', 0);
      set({ auditLogs: [] });
    }
    get().addLogEntry('LIMPIEZA_LOGS', 'El historial del terminal de auditoría fue limpiado.');
  },

  triggerManualDump: async () => {
    const { isDemoMode, addLogEntry } = get();
    await addLogEntry('MANUAL_FEED', 'Sobrecarga de materia prima inducida por el supervisor (+3.0h).');

    if (isDemoMode) {
      set((state) => ({
        equipos: state.equipos.map(eq => eq.id === 1 ? {
          ...eq,
          horas_autonomia: Math.min(Number(eq.horas_autonomia) + 3.0, 8.0)
        } : eq)
      }));
    } else {
      const { data } = await supabase.from('equipos_toc').select('horas_autonomia').eq('id', 1).single();
      if (data) {
        const val = Math.min(Number(data.horas_autonomia) + 3.0, 8.0);
        await supabase.from('equipos_toc').update({ horas_autonomia: val }).eq('id', 1);
      }
    }
  },

  triggerManualDepletion: async () => {
    const { isDemoMode, addLogEntry } = get();
    await addLogEntry('MANUAL_DRAIN', 'Purga manual del buffer forzada por el supervisor (-3.0h).');

    if (isDemoMode) {
      set((state) => ({
        equipos: state.equipos.map(eq => eq.id === 1 ? {
          ...eq,
          horas_autonomia: Math.max(Number(eq.horas_autonomia) - 3.0, 0)
        } : eq)
      }));
    } else {
      const { data } = await supabase.from('equipos_toc').select('horas_autonomia').eq('id', 1).single();
      if (data) {
        const val = Math.max(Number(data.horas_autonomia) - 3.0, 0);
        await supabase.from('equipos_toc').update({ horas_autonomia: val }).eq('id', 1);
      }
    }
  },

  releaseHaccpQuarantine: async (reportNumber) => {
    const { isDemoMode, addLogEntry } = get();
    if (!reportNumber.trim()) return false;

    set({ haccpQuarantine: false, showQualityModal: false, ovenTempInput: 72.0 });
    
    const details = `Liberación de cuarentena aprobada. Reporte Lab ID: ${reportNumber}. Temperatura re-establecida conforme.`;
    await addLogEntry('QUALITY_RELEASE', details, 'Administrador Calidad');

    if (isDemoMode) {
      set((state) => ({
        equipos: state.equipos.map(eq => eq.id === 1 ? { ...eq, temperatura: 72.0 } : eq)
      }));
    } else {
      await supabase.from('equipos_toc').update({ temperatura: 72.0 }).eq('id', 1);
    }
    set({ labReportNumber: '' });
    return true;
  },

  stepSimulation: async () => {
    const {
      isDemoMode,
      equipos,
      operadores,
      ovenTempInput,
      manualPrepSpeed,
      haccpQuarantine,
      addLogEntry
    } = get();

    let currentEquiposList = [...equipos];
    let currentOperadoresList = [...operadores];

    if (!isDemoMode) {
      // Re-fetch current database values to prevent race conditions during updates
      const { data: eqData } = await supabase.from('equipos_toc').select('*').order('id');
      const { data: opData } = await supabase.from('desempeno_personal').select('*');
      if (eqData && opData) {
        currentEquiposList = eqData;
        currentOperadoresList = opData;
      }
    }

    if (currentEquiposList.length === 0 || currentOperadoresList.length === 0) return;

    const horno = currentEquiposList.find(e => e.id === 1)!;

    // 1. Simulación de temperatura del Horno (Drift)
    let currentTemp = ovenTempInput;
    if (Math.random() > 0.6) {
      const drift = (Math.random() - 0.5) * 1.5;
      currentTemp = Math.round((currentTemp + drift) * 10) / 10;
      set({ ovenTempInput: currentTemp });
    }

    let isTempCritical = currentTemp < 68.0;
    let isHaccpTriggered = haccpQuarantine;

    if (isTempCritical && !isHaccpTriggered) {
      isHaccpTriggered = true;
      set({ haccpQuarantine: true });
      await addLogEntry(
        'HACCP_QUARANTINE', 
        `[INOCUIDAD] Temperatura de horno cayó a ${currentTemp}°C (< 68°C). ¡LOTE EN CUARENTENA BLOQUEADO!`, 
        'Sensor Automático PLC'
      );
    }

    // 2. Cálculo del buffer horas_autonomia
    let nuevasHorasBuffer = Number(horno.horas_autonomia);
    if (!isHaccpTriggered) {
      nuevasHorasBuffer -= 0.2; // Horno consume materia
    }
    nuevasHorasBuffer += manualPrepSpeed;

    // Clamps
    if (nuevasHorasBuffer < 0) nuevasHorasBuffer = 0;
    if (nuevasHorasBuffer > 8.0) nuevasHorasBuffer = 8.0;

    // 3. Determinar estado del buffer (Semáforo)
    let nuevoEstadoBuffer = 'AMARILLO';
    if (nuevasHorasBuffer >= 6.0) nuevoEstadoBuffer = 'VERDE'; // WIP congestion
    if (nuevasHorasBuffer <= 2.0) nuevoEstadoBuffer = 'ROJO';   // Starvation risk

    if (nuevoEstadoBuffer !== horno.estado_buffer) {
      await addLogEntry(
        'TRANSICIÓN_BUFFER', 
        `Nivel de Buffer cambió a zona ${nuevoEstadoBuffer} (${nuevasHorasBuffer.toFixed(1)} hrs de autonomía).`
      );
    }

    // 4. Throughput ($T$) calculation
    const isOvenActive = !isHaccpTriggered && nuevoEstadoBuffer !== 'ROJO';
    const incrementoT = isOvenActive ? Math.floor(Math.random() * 30) + 45 : 0;
    const nuevoT = Number(horno.throughput_acumulado) + incrementoT;

    // 5. Update equipments in memory / Supabase
    if (isDemoMode) {
      set({
        equipos: currentEquiposList.map(eq => eq.id === 1 ? {
          ...eq,
          horas_autonomia: Number(nuevasHorasBuffer.toFixed(1)),
          estado_buffer: nuevoEstadoBuffer,
          throughput_acumulado: nuevoT,
          temperatura: currentTemp
        } : eq)
      });
    } else {
      await supabase.from('equipos_toc').update({
        horas_autonomia: Number(nuevasHorasBuffer.toFixed(1)),
        estado_buffer: nuevoEstadoBuffer,
        throughput_acumulado: nuevoT,
        temperatura: currentTemp
      }).eq('id', 1);
    }

    // 6. Update operator performance scores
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
          score += 15;
          status = 'Sincronizado';
        } else if (nuevoEstadoBuffer === 'VERDE') {
          status = '🛑 CONGELADO - Exceso WIP';
        } else {
          score += 5;
          status = 'Soporte de Emergencia';
        }
      } 
      else if (op.equipo_id === 3) { // Packing (Rope) Operators
        if (nuevoEstadoBuffer === 'ROJO') {
          score += 16;
          status = '⚡ Soporte de Emergencia (2x)';
        } else {
          score += 8;
          status = 'Ritmo Óptimo';
        }
      }

      return { ...op, score_toc: score, meta_status: status };
    });

    if (isDemoMode) {
      set({ operadores: updatedOperadores.sort((a, b) => b.score_toc - a.score_toc) });
    } else {
      for (const op of updatedOperadores) {
        await supabase.from('desempeno_personal').update({
          score_toc: op.score_toc,
          meta_status: op.meta_status
        }).eq('id', op.id);
      }
    }
  },

  startSimulation: () => {
    const { isSimulating } = get();
    if (isSimulating) return;

    set({ isSimulating: true });
    get().addLogEntry('ARRANQUE_PLANTA', 'Simulación de producción en marcha.');

    simulationInterval = setInterval(() => {
      get().stepSimulation();
    }, 2000);
  },

  stopSimulation: () => {
    const { isSimulating } = get();
    if (!isSimulating) return;

    if (simulationInterval) {
      clearInterval(simulationInterval);
      simulationInterval = null;
    }
    set({ isSimulating: false });
    get().addLogEntry('PARADA_PLANTA', 'Simulación detenida por el operador jefe.');
  }
}));
