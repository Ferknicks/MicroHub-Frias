/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserRole, SubscriptionStatus, Ofertante } from '../types';

interface SimulatorConsoleProps {
  currentRole: UserRole;
  currentMerchantId: string;
  ofertantes: Ofertante[];
  currentSimulatedDays: number;
  onRoleChange: (role: UserRole) => void;
  onMerchantChange: (id: string) => void;
  onMerchantStatusChange: (status: SubscriptionStatus) => void;
  onAdvanceTime: (days: number) => void;
  onResetSimulation: () => void;
}

export default function SimulatorConsole({
  currentRole,
  currentMerchantId,
  ofertantes,
  currentSimulatedDays,
  onRoleChange,
  onMerchantChange,
  onMerchantStatusChange,
  onAdvanceTime,
  onResetSimulation,
}: SimulatorConsoleProps) {
  const [isOpen, setIsOpen] = useState(false);

  const activeMerchant = ofertantes.find((o) => o.id === currentMerchantId) || ofertantes[0];

  return (
    <div className="fixed bottom-4 left-4 z-50 font-sans">
      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-slate-900 hover:bg-slate-800 text-white rounded-full px-4 py-2.5 shadow-2xl flex items-center gap-2 border border-slate-700 text-xs font-semibold cursor-pointer active:scale-95 transition-all"
      >
        <span className="material-symbols-outlined text-sm animate-spin-slow">cognition</span>
        <span>Consola de Simulación (Día {currentSimulatedDays})</span>
        <span className="material-symbols-outlined text-xs">
          {isOpen ? 'keyboard_arrow_down' : 'keyboard_arrow_up'}
        </span>
      </button>

      {/* Drawer Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            className="mt-2 w-80 bg-slate-900 text-slate-100 rounded-2xl shadow-2xl border border-slate-800 p-5 space-y-4"
          >
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h4 className="text-xs font-extrabold tracking-wider text-slate-400 uppercase flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">settings_suggest</span>
                <span>Sandbox de MicroHub</span>
              </h4>
              <button
                onClick={onResetSimulation}
                className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center gap-0.5 uppercase cursor-pointer"
                title="Reiniciar base de datos de simulación"
              >
                <span className="material-symbols-outlined text-[12px]">refresh</span>
                <span>Reiniciar</span>
              </button>
            </div>

            {/* Role Switcher */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">1. Cambiar Rol / Vista</span>
              <div className="grid grid-cols-3 gap-1">
                {(['demandante', 'ofertante', 'admin'] as UserRole[]).map((role) => (
                  <button
                    key={role}
                    onClick={() => onRoleChange(role)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                      currentRole === role
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-705'
                    }`}
                  >
                    {role === 'demandante' ? 'Cliente' : role === 'ofertante' ? 'Comercio' : 'Admin'}
                  </button>
                ))}
              </div>
            </div>

            {/* Merchant Status Switcher (Visible only if role is Ofertante or just available for fast testing) */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                2. Estado del Comercio Activo
              </span>
              
              {/* Selector for which merchant we simulate */}
              <select
                value={currentMerchantId}
                onChange={(e) => onMerchantChange(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg py-1 px-2.5 text-[10px] text-slate-200 outline-none cursor-pointer mb-1.5"
              >
                {ofertantes.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.plan})
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-1">
                {(['activo', 'gracia', 'bloqueado'] as SubscriptionStatus[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => onMerchantStatusChange(status)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                      activeMerchant.status === status
                        ? status === 'activo'
                          ? 'bg-emerald-600 text-white'
                          : status === 'gracia'
                          ? 'bg-amber-600 text-white animate-pulse'
                          : 'bg-red-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-705'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <p className="text-[9px] text-slate-400 leading-normal">
                {activeMerchant.status === 'activo' && "🟢 Visible y operativo en el feed."}
                {activeMerchant.status === 'gracia' && "🟡 Banner de gracia activo en dashboard."}
                {activeMerchant.status === 'bloqueado' && "🔴 Oculto del feed. Pantalla de bloqueo activa."}
              </p>
            </div>

            {/* Expiration and Time Advance */}
            <div className="space-y-1.5 pt-1.5 border-t border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                3. Control Temporal (Pizarra)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => onAdvanceTime(1)}
                  className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs">fast_forward</span>
                  <span>Avanzar 1 día</span>
                </button>
                <button
                  onClick={() => onAdvanceTime(5)}
                  className="flex-1 py-1.5 bg-blue-700 hover:bg-blue-600 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs">calendar_today</span>
                  <span>Avanzar 5 días</span>
                </button>
              </div>
              <p className="text-[9px] text-slate-400 leading-normal">
                Avanzar tiempo simula el paso de los días. Las publicaciones de vecinos de la pizarra ("Busco Algo") con <b>más de 5 días de antigüedad</b> caducarán y se eliminarán automáticamente.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
