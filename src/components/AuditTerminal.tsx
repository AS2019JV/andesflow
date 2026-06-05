"use client";

import React from 'react';
import { useTOCStore } from '@/store/useTOCStore';

export const AuditTerminal: React.FC = () => {
  const { auditLogs, clearAuditLogs } = useTOCStore();

  return (
    <div className="flex flex-col gap-3 w-full">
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
  );
};
