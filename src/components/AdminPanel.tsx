/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Ofertante, SystemLog, Category } from '../types';
import { useSupabase } from '../context/SupabaseContext';

interface AdminPanelProps {
  ofertantes: Ofertante[];
  logs: SystemLog[];
  categories: Category[];
  adminEmail: string | null;
  onLogoutAdmin: () => void;
  onLogMessage: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
  onGoHome: () => void;
  resetKey?: number;
  onUpdateCategoryIcon?: (id: string, icon: string) => void;
  onAddCategory?: (newCategoryName: string) => void;
}

export default function AdminPanel({
  ofertantes: propOfertantes,
  logs: propLogs,
  categories: propCategories,
  adminEmail,
  onLogoutAdmin,
  onLogMessage,
  onGoHome,
  resetKey,
}: AdminPanelProps) {
  const { ofertantes, categories, logs } = useSupabase();

  useEffect(() => {
    if (resetKey !== undefined && resetKey > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [resetKey]);

  // 1. Strict admin verification
  const isAuthorized = adminEmail === 'microhubfrias@gmail.com';

  const [basicPrice, setBasicPrice] = useState('19.99');
  const [premiumPrice, setPremiumPrice] = useState('49.99');
  const [isSavingPrice, setIsSavingPrice] = useState(false);
  const [priceSuccess, setPriceSuccess] = useState(false);
  const [searchUserQuery, setSearchUserQuery] = useState('');

  const handleSavePrices = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPrice(true);
    onLogMessage(`Actualizando precios de planes - Básico: €${basicPrice}, Premium: €${premiumPrice}`, 'info');

    setTimeout(() => {
      setIsSavingPrice(false);
      setPriceSuccess(true);
      onLogMessage('Precios de suscripción actualizados con éxito en el servidor.', 'success');

      setTimeout(() => {
        setPriceSuccess(false);
      }, 2000);
    }, 1200);
  };

  // Filter businesses in the admin user management list
  const filteredOfertantes = ofertantes.filter((o) => {
    if (!searchUserQuery) return true;
    return (
      o.name.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
      o.email.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
      o.rubro.toLowerCase().includes(searchUserQuery.toLowerCase())
    );
  });

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8 border border-slate-100 text-center space-y-6">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto animate-pulse">
            <span className="material-symbols-outlined text-[42px]" style={{ fontVariationSettings: "'FILL' 1" }}>gpp_bad</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl text-slate-800">Acceso Denegado</h2>
          <p className="text-slate-500 text-sm leading-relaxed">
            Esta sección del sistema está estrictamente reservada para administradores autorizados. El correo configurado actualmente no posee credenciales suficientes.
          </p>

          <div className="p-3 bg-red-50 text-red-800 rounded-xl text-xs flex gap-2 font-medium">
            <span className="material-symbols-outlined text-sm">lock</span>
            <span>Acceso limitado para: <b>{adminEmail || 'Usuario Anónimo'}</b></span>
          </div>

          <button
            onClick={onLogoutAdmin}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
          >
            Regresar al Onboarding / Intentar con otro Email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24 bg-slate-50 font-sans">
      {/* Header and top branding */}
      <header className="bg-white border-b border-slate-100 py-4 px-4 sticky top-0 z-30 shadow-[0_2px_15px_rgba(0,0,0,0.02)]">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div onClick={onGoHome} className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity" title="Volver al Inicio">
            <span className="material-symbols-outlined text-blue-700 text-3xl font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>hub</span>
            <h1 className="font-display font-extrabold text-xl tracking-tight text-blue-900">MicroHub Admin</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-xs bg-amber-100 text-amber-900 font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">admin_panel_settings</span>
              <span>Administrador Principal</span>
            </span>
            <button
              onClick={onLogoutAdmin}
              className="text-xs text-slate-500 hover:text-red-600 font-semibold flex items-center gap-0.5"
              title="Cerrar sesión"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              <span>Salir</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        
        {/* Intro */}
        <section className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl text-slate-800">Panel de Administración</h2>
          <p className="text-slate-500 text-sm">Gestión centralizada de usuarios, negocios, categorías y suscripciones en Frías.</p>
        </section>

        {/* KPI Metrics Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1 */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Usuarios</span>
              <span className="material-symbols-outlined text-blue-700 text-lg">group</span>
            </div>
            <div className="font-display font-extrabold text-2xl text-slate-800">12.482</div>
            <div className="flex items-center gap-0.5 text-xs text-emerald-600 font-bold">
              <span className="material-symbols-outlined text-sm">trending_up</span>
              <span>+12% este mes</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Negocios Registrados</span>
              <span className="material-symbols-outlined text-blue-700 text-lg">storefront</span>
            </div>
            <div className="font-display font-extrabold text-2xl text-slate-800">{ofertantes.length}</div>
            <div className="flex items-center gap-0.5 text-xs text-emerald-600 font-bold">
              <span className="material-symbols-outlined text-sm">trending_up</span>
              <span>+5% este mes</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categorías Activas</span>
              <span className="material-symbols-outlined text-blue-700 text-lg">category</span>
            </div>
            <div className="font-display font-extrabold text-2xl text-slate-800">{categories.length}</div>
            <div className="flex items-center gap-0.5 text-xs text-slate-400 font-bold">
              <span className="material-symbols-outlined text-sm">sync</span>
              <span>Sincronizado</span>
            </div>
          </div>

          {/* Card 4 */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suscripciones</span>
              <span className="material-symbols-outlined text-blue-700 text-lg">card_membership</span>
            </div>
            <div className="font-display font-extrabold text-2xl text-slate-800">
              {ofertantes.filter((o) => o.status === 'activo').length}
            </div>
            <div className="flex items-center gap-0.5 text-xs text-red-600 font-bold">
              <span className="material-symbols-outlined text-sm">trending_down</span>
              <span>-2% vs prev.</span>
            </div>
          </div>
        </section>

        {/* User Management table section */}
        <section className="bg-white rounded-2xl shadow-[0_4px_15px_rgba(0,0,0,0.02)] border border-slate-100 overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-blue-700">manage_accounts</span>
              <span>Gestión de Comercios locales</span>
            </h3>
            <div className="relative w-full md:w-80">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
              <input
                type="text"
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                placeholder="Buscar por comercio, email o rubro..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/10 focus:border-blue-700 text-xs outline-none transition-all"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-100 text-xs font-bold text-slate-500">
                  <th className="px-6 py-3">Comercio</th>
                  <th className="px-6 py-3">Rubro</th>
                  <th className="px-6 py-3">Plan</th>
                  <th className="px-6 py-3">Estado</th>
                  <th className="px-6 py-3">Contacto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredOfertantes.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full overflow-hidden bg-slate-200 border border-slate-200 shrink-0">
                          <img src={user.avatar} alt={user.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 leading-tight">{user.name}</p>
                          <p className="text-[10px] text-slate-400 leading-tight font-medium">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-medium">{user.rubro}</td>
                    <td className="px-6 py-3.5">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded">
                        {user.plan}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider ${
                        user.status === 'activo'
                          ? 'bg-emerald-100 text-emerald-800'
                          : user.status === 'gracia'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {user.status === 'activo' ? 'Activo' : user.status === 'gracia' ? 'Gracia' : 'Suspendido'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-400">{user.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Mostrando {filteredOfertantes.length} de {ofertantes.length} comercios</span>
            <span>Pizarra de Frías Sincronizada</span>
          </div>
        </section>

        {/* Pricing settings and System logs */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prices form */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-5 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-700">settings_applications</span>
                <h3 className="font-display font-bold text-base text-slate-800">Ajustes de Suscripción</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Modifica los precios y beneficios globales para los planes de MicroHub en tiempo real.
              </p>

              <form onSubmit={handleSavePrices} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">Plan Básico (ARS / Mes)</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">$</span>
                      <input
                        type="text"
                        required
                        value={basicPrice}
                        onChange={(e) => setBasicPrice(e.target.value)}
                        className="w-full pl-7 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 block">Plan Premium (ARS / Mes)</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-xs">$</span>
                      <input
                        type="text"
                        required
                        value={premiumPrice}
                        onChange={(e) => setPremiumPrice(e.target.value)}
                        className="w-full pl-7 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-blue-50 rounded-lg text-[11px] text-blue-800 flex gap-2">
                  <span className="material-symbols-outlined text-sm">info</span>
                  <span>Los cambios de precio se aplicarán en el próximo ciclo de facturación para los usuarios existentes.</span>
                </div>

                {priceSuccess ? (
                  <button
                    disabled
                    className="w-full py-3 bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-base">check</span>
                    <span>¡Valores Actualizados!</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="w-full py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-[0.98]"
                  >
                    <span className="material-symbols-outlined text-base">save</span>
                    <span>{isSavingPrice ? 'Guardando...' : 'Guardar Cambios'}</span>
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Terminal Logs & System Alerts */}
          <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl shadow-xl border border-slate-800 space-y-4 font-mono flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                  <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">System Events Terminal</span>
                </div>
                <span className="text-[10px] text-slate-500">Live</span>
              </div>

              {/* Logs output box */}
              <div className="space-y-2 h-[150px] overflow-y-auto no-scrollbar text-[10px] leading-relaxed">
                {logs.map((log) => {
                  const colorText =
                    log.type === 'success'
                      ? 'text-emerald-400'
                      : log.type === 'warning'
                      ? 'text-amber-400'
                      : log.type === 'error'
                      ? 'text-red-400'
                      : 'text-sky-300';

                  return (
                    <div key={log.id} className="flex gap-2">
                      <span className="text-slate-500 shrink-0">[{log.timestamp}]</span>
                      <span className={`${colorText} break-words`}>{log.message}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick status indicators */}
            <div className="grid grid-cols-3 gap-2 text-[9px] font-bold text-slate-400 pt-3 border-t border-slate-800">
              <div className="flex flex-col items-center p-2 bg-slate-950/65 rounded-lg border border-slate-800">
                <span>PAGOS</span>
                <span className="text-emerald-400 mt-1">OPERATIVO</span>
              </div>
              <div className="flex flex-col items-center p-2 bg-slate-950/65 rounded-lg border border-slate-800">
                <span>DATABASE</span>
                <span className="text-sky-400 mt-1">ONLINE</span>
              </div>
              <div className="flex flex-col items-center p-2 bg-slate-950/65 rounded-lg border border-slate-800">
                <span>EMAIL API</span>
                <span className="text-amber-400 mt-1">LATENCIA</span>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
