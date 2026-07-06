/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Category, Offer, Demand, Ofertante } from '../types';
import { checkContentModeration } from '../utils';
import { useSupabase } from '../context/SupabaseContext';

interface DemandanteFeedProps {
  currentSimulatedDays: number;
  onGoHome: () => void;
  resetKey?: number;
  onLogMessage?: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
  onRegisterMerchant?: (merchant: Ofertante) => void;
  onSetCurrentMerchantId?: (id: string) => void;
  onRoleChange?: (role: 'demandante' | 'ofertante' | 'admin' | 'onboarding') => void;
  isMerchantNavigation?: boolean; // flag to customize UI for browsing merchants
  merchantNameSimulated?: string;
  initialBuyerName?: string;
  initialBuyerEmail?: string;
  onReturnToDashboard?: () => void;
}

export default function DemandanteFeed({
  currentSimulatedDays,
  onGoHome,
  resetKey,
  onLogMessage,
  onRegisterMerchant,
  onSetCurrentMerchantId,
  onRoleChange,
  isMerchantNavigation = false,
  merchantNameSimulated = "",
  initialBuyerName = "",
  initialBuyerEmail = "",
  onReturnToDashboard,
}: DemandanteFeedProps) {
  const {
    addDemand,
    editDemand,
    deleteDemand,
    searchOffers,
    searchDemands,
    ofertantes,
    offers,
    demands,
    categories,
  } = useSupabase();

  // Navigation & View Toggles
  const [activeSubTab, setActiveSubTab] = useState<'feed' | 'perfil'>('feed');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDemandModal, setShowAddDemandModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState<Offer | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);

  // Buyer Details & Search History States
  const [buyerName, setBuyerName] = useState(initialBuyerName || 'Juan Delgado');
  const [buyerEmail, setBuyerEmail] = useState(initialBuyerEmail || 'juan.delgado@frias.com');

  useEffect(() => {
    if (initialBuyerName) {
      setBuyerName(initialBuyerName);
    }
  }, [initialBuyerName]);

  useEffect(() => {
    if (initialBuyerEmail) {
      setBuyerEmail(initialBuyerEmail);
    }
  }, [initialBuyerEmail]);
  const [searchHistory, setSearchHistory] = useState<string[]>([
    'Plomero y Gas',
    'croissants',
    'Servicio Técnico',
    'Odontólogo'
  ]);

  // Selected Merchant Profile Modal State
  const [selectedMerchantProfile, setSelectedMerchantProfile] = useState<Ofertante | null>(null);

  // Turnos online appointment booking simulation inside merchant profile
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [appointmentSuccess, setAppointmentSuccess] = useState(false);

  // Editing demand state
  const [editingDemand, setEditingDemand] = useState<Demand | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editLocation, setEditLocation] = useState('');

  // Conversion wizard state (Buyer -> Seller)
  const [isConverting, setIsConverting] = useState(false);
  const [convRubro, setConvRubro] = useState(categories[0]?.name || 'Gastronomía');
  const [convCustomRubroText, setConvCustomRubroText] = useState('');
  const [convLocation, setConvLocation] = useState('A 0.5 km de ti • Centro');
  const [convDescription, setConvDescription] = useState('');
  const [convPlan, setConvPlan] = useState<'Básico' | 'Premium'>('Básico');
  const [convSuccess, setConvSuccess] = useState(false);

  useEffect(() => {
    if (resetKey !== undefined && resetKey > 0) {
      setSelectedCategory(null);
      setSearchQuery('');
      setShowAddDemandModal(false);
      setShowContactModal(null);
      setModerationError(null);
      setActiveSubTab('feed');
      setSelectedMerchantProfile(null);
      setIsConverting(false);
      setConvSuccess(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [resetKey]);

  // Save searches dynamically
  const performSearch = (q: string) => {
    setSearchQuery(q);
    if (q.trim() && !searchHistory.includes(q.trim())) {
      setSearchHistory(prev => [q.trim(), ...prev].slice(0, 8));
    }
  };

  // Demand form states
  const [demandTitle, setDemandTitle] = useState('');
  const [demandLocation, setDemandLocation] = useState('');
  const [demandCreator, setDemandCreator] = useState('');

  const [displayedOffers, setDisplayedOffers] = useState<Offer[]>([]);
  const [displayedDemands, setDisplayedDemands] = useState<Demand[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const runSearch = async () => {
      setSearching(true);
      let resultsOffers = await searchOffers(searchQuery);
      
      resultsOffers = resultsOffers.filter((off) => {
        const merch = ofertantes.find((o) => o.id === off.oId);
        return merch ? merch.status !== 'bloqueado' : true;
      });

      if (selectedCategory && !searchQuery) {
        resultsOffers = resultsOffers.filter(
          (off) => off.category.toLowerCase() === selectedCategory.toLowerCase()
        );
      }
      
      let resultsDemands = await searchDemands(searchQuery);
      
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
      
      resultsDemands = resultsDemands.filter(d => 
        new Date(d.createdAt).getTime() >= fiveDaysAgo.getTime()
      );

      if (selectedCategory && !searchQuery) {
        resultsDemands = resultsDemands.filter(d => 
          d.title.toLowerCase().includes(selectedCategory.toLowerCase())
        );
      }

      setDisplayedOffers(resultsOffers);
      setDisplayedDemands(resultsDemands);
      setSearching(false);
    };

    runSearch();
  }, [searchQuery, selectedCategory, offers, demands, ofertantes]);

  const filteredOffers = displayedOffers;
  const activeDemands = displayedDemands;

  const getMerchantStatus = (oId: string) => {
    const merch = ofertantes.find((o) => o.id === oId);
    return merch ? merch.status : 'activo';
  };

  const getMerchantName = (oId: string) => {
    const merch = ofertantes.find((o) => o.id === oId);
    return merch ? merch.name : 'Comercio Local';
  };

  const getMerchantDetails = (oId: string) => {
    return ofertantes.find((o) => o.id === oId);
  };

  const handlePostDemand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demandTitle.trim() || !demandLocation.trim() || !demandCreator.trim()) return;

    // Check content moderation
    const titleCheck = checkContentModeration(demandTitle);
    const locCheck = checkContentModeration(demandLocation);
    const creatorCheck = checkContentModeration(demandCreator);

    if (!titleCheck.isValid || !locCheck.isValid || !creatorCheck.isValid) {
      const offender = !titleCheck.isValid 
        ? titleCheck.matchedTerm 
        : (!locCheck.isValid ? locCheck.matchedTerm : creatorCheck.matchedTerm);
      
      setModerationError(`La publicación fue bloqueada automáticamente por contener lenguaje ofensivo, obsceno, agresivo o de índole sexual ("${offender}"). Por favor, revisa tus palabras.`);
      
      if (onLogMessage) {
        onLogMessage(`MODERACIÓN: Publicación bloqueada al demandante "${demandCreator}" por contener término prohibido: "${offender}".`, 'error');
      }
      return;
    }

    await addDemand(demandTitle, demandLocation, demandCreator);
    setDemandTitle('');
    setDemandLocation('');
    setDemandCreator('');
    setModerationError(null);
    setShowAddDemandModal(false);
  };

  return (
    <div className="min-h-screen pb-24 bg-slate-50 font-sans">
      {/* Top Header & Branding */}
      <header className="sticky top-0 z-30 bg-white shadow-[0_2px_15px_rgba(0,0,0,0.03)] border-b border-slate-100 py-4 px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <div onClick={onGoHome} className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity" title="Volver al Inicio">
              <span className="material-symbols-outlined text-blue-700 text-3xl font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>hub</span>
              <h1 className="font-display font-extrabold text-2xl tracking-tight text-blue-900">MicroHub</h1>
            </div>

            <div className="flex items-center gap-2">
              {isMerchantNavigation && onReturnToDashboard && (
                <button
                  onClick={onReturnToDashboard}
                  className="flex items-center gap-1 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
                  title="Volver a mi panel de control de negocio"
                >
                  <span className="material-symbols-outlined text-sm">dashboard</span>
                  <span>Mi Negocio</span>
                </button>
              )}
              {isMerchantNavigation ? (
                <span className="text-xs bg-blue-100 text-blue-800 font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                  <span className="material-symbols-outlined text-sm">storefront</span>
                  <span>Modo Vista: {merchantNameSimulated}</span>
                </span>
              ) : (
                <span className="text-xs bg-emerald-100 text-emerald-800 font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span>Navegando Gratis (Demandante)</span>
                </span>
              )}
            </div>
          </div>

          {/* Smart Search Bar */}
          <div className="relative">
            <div className="flex items-center bg-slate-50 border border-slate-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/10 rounded-full px-4 py-3 shadow-sm transition-all">
              <span className="material-symbols-outlined text-slate-400 mr-2">search</span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    performSearch(searchQuery);
                  }
                }}
                placeholder="Buscar en MicroHub (sushi, plomero, croissants...)"
                className="bg-transparent border-none p-0 flex-1 focus:ring-0 text-sm text-slate-800 placeholder:text-slate-400 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 hover:bg-slate-200 rounded-full text-slate-400 transition-colors mr-2 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
              <div className="h-5 w-[1px] bg-slate-200 mx-2"></div>
              <button
                onClick={() => setSelectedCategory(null)}
                className={`flex items-center justify-center p-1 rounded-full transition-colors ${
                  selectedCategory ? 'text-blue-700 bg-blue-50' : 'text-slate-400'
                }`}
                title="Limpiar filtros"
              >
                <span className="material-symbols-outlined">tune</span>
              </button>
            </div>
          </div>

          {/* Sub-tabs inside standard user view */}
          {!isMerchantNavigation && (
            <div className="flex border-b border-slate-100 pt-2">
              <button
                onClick={() => {
                  setActiveSubTab('feed');
                  setIsConverting(false);
                }}
                className={`flex-1 pb-2 text-center text-sm font-bold transition-all border-b-2 ${
                  activeSubTab === 'feed'
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-base">newspaper</span>
                  <span>Cartelera Principal</span>
                </div>
              </button>
              <button
                onClick={() => setActiveSubTab('perfil')}
                className={`flex-1 pb-2 text-center text-sm font-bold transition-all border-b-2 ${
                  activeSubTab === 'perfil'
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5 font-sans">
                  <span className="material-symbols-outlined text-base">account_circle</span>
                  <span>Mi Perfil Comprador</span>
                </div>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-8">
        
        {activeSubTab === 'perfil' ? (
          /* BUYER PROFILE SCREEN & WIZARDS */
          <section className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xl rounded-full flex items-center justify-center shrink-0 shadow-md">
                  {buyerName.charAt(0)}
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-extrabold text-lg text-slate-800">{buyerName}</h2>
                    <span className="bg-blue-50 text-blue-700 text-[9px] font-extrabold px-1.5 py-0.5 rounded-md">COMPRADOR</span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium">{buyerEmail}</p>
                </div>
              </div>
              <button
                onClick={() => setActiveSubTab('feed')}
                className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-xl shadow-sm transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">newspaper</span>
                <span>Ver Cartelera</span>
              </button>
            </div>

            {/* Búsquedas Recientes */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">history</span>
                  <span>Historial de Búsquedas</span>
                </h3>
                {searchHistory.length > 0 && (
                  <button
                    onClick={() => setSearchHistory([])}
                    className="text-[10px] text-red-500 font-semibold hover:underline"
                  >
                    Borrar Historial
                  </button>
                )}
              </div>
              {searchHistory.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No tienes búsquedas registradas en esta sesión.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {searchHistory.map((sh, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSearchQuery(sh);
                        setActiveSubTab('feed');
                      }}
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-full transition-colors flex items-center gap-1.5"
                    >
                      <span>{sh}</span>
                      <span className="material-symbols-outlined text-[10px] text-slate-400">north_east</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Mis Demandas Publicadas with complete Edit & Delete operations */}
            <div className="space-y-3 pt-5 border-t border-slate-100">
              <div className="flex justify-between items-center">
                <h3 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">campaign</span>
                  <span>Mis Pedidos / Búsquedas Activas ("Busco algo")</span>
                </h3>
              </div>

              {demands.filter(d => d.createdBy.toLowerCase() === buyerName.toLowerCase()).length === 0 ? (
                <div className="text-center p-6 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl space-y-2">
                  <span className="material-symbols-outlined text-slate-300 text-2xl">campaign</span>
                  <p className="text-xs text-slate-400 italic">Aún no has publicado ninguna demanda en la pizarra comunitaria.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {demands.filter(d => d.createdBy.toLowerCase() === buyerName.toLowerCase()).map((dem) => (
                    <div
                      key={dem.id}
                      className="p-4 bg-slate-50 border border-slate-200/60 rounded-xl flex justify-between items-center gap-4 hover:border-slate-300 transition-colors"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-800">"{dem.title}"</p>
                        <p className="text-[11px] text-slate-400 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">location_on</span>
                          <span>{dem.location}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setEditingDemand(dem);
                            setEditTitle(dem.title);
                            setEditLocation(dem.location);
                          }}
                          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                          title="Editar publicación"
                        >
                          <span className="material-symbols-outlined text-sm">edit</span>
                        </button>
                        <button
                          onClick={async () => {
                            await deleteDemand(dem.id);
                            if (onLogMessage) {
                              onLogMessage(`Publicación "${dem.title}" eliminada con éxito por el usuario.`, 'info');
                            }
                          }}
                          className="w-8 h-8 rounded-full bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors"
                          title="Eliminar publicación"
                        >
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Become a Seller Onboarding Module with Subscriptions */}
            <div className="pt-6 border-t border-slate-100">
              {!isConverting ? (
                <div className="bg-gradient-to-br from-blue-50/70 to-indigo-50/70 border border-blue-100 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-blue-700 font-bold text-xl">storefront</span>
                    <h4 className="font-display font-bold text-sm text-blue-900">¿Quieres ofrecer servicios o vender?</h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Conviértete en ofertante hoy mismo sin necesidad de crear otra cuenta o registrar otro correo. Completa los datos comerciales restantes y publica tu catálogo.
                  </p>
                  <button
                    onClick={() => {
                      setIsConverting(true);
                      setConvSuccess(false);
                    }}
                    className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
                  >
                    <span>Quiero ofrecer mis servicios / vender</span>
                    <span className="material-symbols-outlined text-sm">arrow_forward</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!convLocation.trim()) {
                      alert("Por favor, ingresa una ubicación válida");
                      return;
                    }
                    
                    const finalRubro = convRubro === 'Otro' ? convCustomRubroText.trim() : convRubro;
                    if (!finalRubro) {
                      alert("Por favor, ingresa un rubro o categoría específica");
                      return;
                    }

                    // Moderation checks on description/rubro
                    const descCheck = checkContentModeration(convDescription);
                    const rubroCheck = checkContentModeration(finalRubro);
                    if (!descCheck.isValid || !rubroCheck.isValid) {
                      const matchedWord = !descCheck.isValid ? descCheck.matchedTerm : rubroCheck.matchedTerm;
                      alert(`El registro contiene palabras indebidas o inapropiadas ("${matchedWord}"). Corrígelo.`);
                      return;
                    }

                    const generatedId = `ofertante-conv-${Date.now()}`;
                    const newMerch: Ofertante = {
                      id: generatedId,
                      name: buyerName,
                      email: buyerEmail,
                      rubro: finalRubro,
                      plan: convPlan,
                      status: 'activo',
                      viewsToday: 0,
                      newOrders: 0,
                      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150', // Nice prefilled avatar
                      location: convLocation,
                      registeredAt: new Date().toISOString()
                    };

                    if (onRegisterMerchant) onRegisterMerchant(newMerch);
                    if (onSetCurrentMerchantId) onSetCurrentMerchantId(generatedId);
                    
                    if (onLogMessage) {
                      onLogMessage(`¡SANDBOX! Cuenta de "${buyerName}" convertida exitosamente a Vendedor Premium/Básico en rubro "${finalRubro}"`, 'success');
                    }
                    
                    // Force switch view role to Ofertante
                    if (onRoleChange) onRoleChange('ofertante');
                  }}
                  className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/50">
                    <h4 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1">
                      <span className="material-symbols-outlined text-blue-700 text-base">storefront</span>
                      <span>Onboarding de Vendedor</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsConverting(false)}
                      className="text-xs text-slate-400 hover:underline"
                    >
                      Cancelar
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Nombre Comercial</label>
                      <input type="text" value={buyerName} disabled className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 font-medium cursor-not-allowed" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Email Registrado</label>
                      <input type="text" value={buyerEmail} disabled className="w-full bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 font-medium cursor-not-allowed" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Rubro de tu Negocio / Servicio</label>
                    <select
                      value={convRubro}
                      onChange={(e) => setConvRubro(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                      <option value="Otro">Otro (Especificar manualmente)</option>
                    </select>
                    {convRubro === 'Otro' && (
                      <input
                        type="text"
                        placeholder="Ingresa tu categoría (ej: Plomeria y Gas, Peluquería...)"
                        value={convCustomRubroText}
                        onChange={(e) => setConvCustomRubroText(e.target.value)}
                        className="w-full mt-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Dirección / Ubicación Comercial</label>
                    <input
                      type="text"
                      value={convLocation}
                      onChange={(e) => setConvLocation(e.target.value)}
                      placeholder="Ej: Barrio Centro, Frías • A 0.4 km"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Descripción corta de tus servicios</label>
                    <textarea
                      rows={3}
                      value={convDescription}
                      onChange={(e) => setConvDescription(e.target.value)}
                      placeholder="Ej: Gasista matriculado, reparaciones de plomería domiciliaria, urgencias 24 hs."
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-700 font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Elige tu Plan de Membresía</label>
                    <div className="grid grid-cols-2 gap-3">
                      <div
                        onClick={() => setConvPlan('Básico')}
                        className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between ${
                          convPlan === 'Básico'
                            ? 'border-slate-800 bg-slate-50'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <h5 className="font-bold text-slate-800 text-xs">Plan Básico</h5>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">Permite subir ofertas y aparecer en búsquedas.</p>
                        </div>
                        <span className="text-[10px] font-extrabold text-slate-700 mt-2">¡Prueba Gratis!</span>
                      </div>

                      <div
                        onClick={() => setConvPlan('Premium')}
                        className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between relative overflow-hidden ${
                          convPlan === 'Premium'
                            ? 'border-emerald-600 bg-emerald-50/40'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <span className="absolute top-0 right-0 bg-emerald-700 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-bl">Premium</span>
                        <div>
                          <h5 className="font-bold text-emerald-800 text-xs">Plan Premium</h5>
                          <p className="text-[10px] text-emerald-600 mt-0.5 leading-normal">Incluye Turnero Google Calendar y Sello Pro.</p>
                        </div>
                        <span className="text-[10px] font-extrabold text-emerald-700 mt-2">Citas Online</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold transition-all shadow-md active:scale-[0.98] cursor-pointer"
                  >
                    Confirmar Registro & Convertirme en Vendedor
                  </button>
                </form>
              )}
            </div>
          </section>
        ) : (
          /* CARTELERA FEED PRINCIPAL */
          <>
            {/* Explorar Categorías */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-800 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-blue-700 text-xl">grid_view</span>
                  <span>Explorar Categorías</span>
                </h2>
                {selectedCategory && (
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className="text-xs font-semibold text-blue-700 hover:underline"
                  >
                    Ver Todas
                  </button>
                )}
              </div>

              {/* Horizontal Scroll categories WITH scrollbars for mobile */}
              <div className="flex overflow-x-auto gap-3.5 pb-2 custom-scrollbar scroll-smooth">
                {categories.map((cat) => {
                  const isSelected = selectedCategory?.toLowerCase() === cat.name.toLowerCase();
                  return (
                    <button
                      key={cat.id}
                      onClick={() =>
                        setSelectedCategory(isSelected ? null : cat.name.toLowerCase())
                      }
                      className="flex flex-col items-center gap-1.5 min-w-[76px] transition-transform duration-200 active:scale-95 shrink-0"
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm ${
                          isSelected
                            ? 'bg-blue-700 text-white ring-2 ring-blue-500/20 scale-105'
                            : `${cat.colorBg} ${cat.colorText}`
                        }`}
                      >
                        <span className="material-symbols-outlined text-2xl">{cat.icon}</span>
                      </div>
                      <span
                        className={`text-xs font-medium truncate max-w-[80px] ${
                          isSelected ? 'text-blue-900 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Split layout: when a Category is active, we render Offers + directory side panel */}
            {selectedCategory ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Column 1 & 2: Offers matching this category */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Client active requests ("Busco Algo") */}
                  <section className="space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-blue-700 text-lg font-bold">campaign</span>
                        <span>Busco Algo (Pizarra Comunitaria)</span>
                      </h3>
                    </div>
                    {activeDemands.filter(d => d.title.toLowerCase().includes(selectedCategory.toLowerCase()) || categories.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase())?.name.toLowerCase() === selectedCategory.toLowerCase()).length === 0 ? (
                      <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400 italic">
                        No hay pedidos activos de vecinos en esta categoría.
                      </div>
                    ) : (
                      <div className="flex overflow-x-auto gap-4 pb-2 custom-scrollbar">
                        {activeDemands
                          .filter(d => d.title.toLowerCase().includes(selectedCategory.toLowerCase()) || d.title.toLowerCase().includes('croiss') || d.title.toLowerCase().includes('plom') || d.title.toLowerCase().includes('gas'))
                          .map((dem) => {
                            const ageInDays = currentSimulatedDays - dem.daysAgoSimulated;
                            const daysLeft = 5 - ageInDays;
                            return (
                              <div
                                key={dem.id}
                                className="min-w-[260px] max-w-[280px] bg-sky-50 border border-sky-100 rounded-xl p-3.5 flex flex-col justify-between shadow-sm shrink-0 relative overflow-hidden"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-1 text-[10px] text-sky-800 font-semibold">
                                    <span className="material-symbols-outlined text-xs">location_on</span>
                                    <span>{dem.location}</span>
                                    <span className="mx-1">•</span>
                                    <span>Por {dem.createdBy}</span>
                                  </div>
                                  <p className="font-display font-semibold text-slate-800 text-xs leading-snug line-clamp-2">
                                    "{dem.title}"
                                  </p>
                                </div>
                                <div className="mt-3 pt-2.5 border-t border-sky-100/60 flex items-center justify-between text-[11px] text-slate-500">
                                  <span className="font-mono text-[9px] text-slate-400">Expira en {daysLeft}d</span>
                                  <button
                                    onClick={() => alert(`Propuesta de servicio conectada con ${dem.createdBy}!`)}
                                    className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-2.5 py-1 rounded-lg transition-colors text-[10px]"
                                  >
                                    Conectar
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </section>

                  {/* Offers matching selected category */}
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-blue-700 text-lg">shopping_bag</span>
                        <span>Ofertas en {categories.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase())?.name || selectedCategory}</span>
                      </h3>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
                        {filteredOffers.length} {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}
                      </span>
                    </div>

                    {filteredOffers.length === 0 ? (
                      <div className="bg-white rounded-2xl p-6 text-center border border-slate-150 shadow-sm space-y-3">
                        <span className="material-symbols-outlined text-2xl text-amber-500">sentiment_dissatisfied</span>
                        <p className="text-xs text-slate-500">No se encontraron ofertas activas en esta categoría. Consulta nuestro directorio de profesionales a la derecha.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {filteredOffers.map((off) => {
                          const merchant = getMerchantDetails(off.oId);
                          const isPremium = merchant?.plan === 'Premium';
                          return (
                            <article
                              key={off.id}
                              onClick={() => setShowContactModal(off)}
                              className="bg-white rounded-xl overflow-hidden shadow-[0_4px_15px_rgba(0,0,0,0.03)] border border-slate-100 hover:shadow-md hover:border-slate-200 transition-all duration-300 group cursor-pointer flex flex-col justify-between"
                            >
                              <div>
                                <div className="relative h-36 overflow-hidden bg-slate-100">
                                  <img src={off.imageUrl} alt={off.title} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                  {isPremium && (
                                    <span className="absolute top-2.5 left-2.5 bg-emerald-700 text-white text-[9px] font-bold px-2 py-0.5 rounded-md flex items-center gap-0.5 shadow-sm">
                                      <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                      <span>RECOMENDADO</span>
                                    </span>
                                  )}
                                </div>
                                <div className="p-3.5 space-y-1">
                                  <h4 className="font-display font-bold text-sm text-slate-800 line-clamp-2 leading-snug group-hover:text-blue-700 transition-colors">{off.title}</h4>
                                  <div className="flex items-center gap-1 text-[10px] text-slate-500">
                                    <span className="material-symbols-outlined text-sm">storefront</span>
                                    <span className="truncate">{merchant?.name}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="px-3.5 pb-3 pt-1 flex justify-between items-center border-t border-slate-50/80">
                                <span className="font-display font-extrabold text-sm text-blue-700">{off.price}</span>
                                <span className="text-[10px] font-bold text-blue-700 bg-blue-50 group-hover:bg-blue-700 group-hover:text-white px-2 py-1 rounded-lg transition-all flex items-center gap-0.5">
                                  <span>Ver Oferta</span>
                                  <span className="material-symbols-outlined text-[10px]">arrow_forward</span>
                                </span>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>

                {/* Column 3: Directorio de Profesionales (A-Z) */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <h3 className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-blue-700 text-lg font-bold">person_search</span>
                        <span>Profesionales (A-Z)</span>
                      </h3>
                      <span className="text-[9px] bg-blue-50 text-blue-700 font-extrabold px-2 py-0.5 rounded-full uppercase">
                        {ofertantes.filter(o => o.rubro.toLowerCase() === selectedCategory.toLowerCase()).length} Guías
                      </span>
                    </div>

                    {ofertantes.filter(o => o.rubro.toLowerCase() === selectedCategory.toLowerCase()).length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No hay profesionales registrados aún bajo este rubro.</p>
                    ) : (
                      <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1 custom-scrollbar">
                        {ofertantes
                          .filter(o => o.rubro.toLowerCase() === selectedCategory.toLowerCase())
                          .sort((a, b) => a.name.localeCompare(b.name))
                          .map((merch) => {
                            const isPremium = merch.plan === 'Premium';
                            return (
                              <div
                                key={merch.id}
                                onClick={() => {
                                  setSelectedMerchantProfile(merch);
                                  setAppointmentSuccess(false);
                                  setAppointmentDate('');
                                  setAppointmentTime('');
                                }}
                                className="p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 bg-slate-50/70 hover:bg-blue-50/30 transition-all cursor-pointer flex items-center justify-between gap-3 group"
                              >
                                <div className="flex items-center gap-2.5 overflow-hidden">
                                  <div className="w-9 h-9 rounded-full overflow-hidden bg-slate-200 border border-slate-200 shrink-0 shadow-sm">
                                    <img src={merch.avatar} alt={merch.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                  </div>
                                  <div className="overflow-hidden">
                                    <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-700 transition-colors flex items-center gap-1">
                                      <span>{merch.name}</span>
                                      {isPremium && (
                                        <span className="material-symbols-outlined text-xs text-emerald-600 font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                      )}
                                    </h4>
                                    <p className="text-[10px] text-slate-400 truncate">{merch.location}</p>
                                  </div>
                                </div>
                                <span className="material-symbols-outlined text-xs text-slate-400 group-hover:text-blue-700 transition-transform group-hover:translate-x-0.5">arrow_forward</span>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            ) : (
              /* Normal Home layout with no Category selected */
              <>
                {/* Client active requests ("Busco Algo") */}
                <section className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="font-display font-bold text-lg text-slate-800 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-blue-700 text-xl font-bold">campaign</span>
                      <span>Busco Algo (Pizarra Comunitaria)</span>
                    </h3>
                    <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {activeDemands.length} activas
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 -mt-1 leading-relaxed">
                    Publicaciones de vecinos buscando servicios locales. Caducan y desaparecen automáticamente a los 5 días.
                  </p>

                  {activeDemands.length === 0 ? (
                    <div className="bg-slate-100/50 border border-dashed border-slate-200 rounded-xl p-6 text-center text-slate-400 text-sm">
                      <span className="material-symbols-outlined text-3xl mb-1 text-slate-300">chat_bubble_outline</span>
                      <p>No hay demandas activas de vecinos en este momento.</p>
                    </div>
                  ) : (
                    <div className="flex overflow-x-auto gap-4 pb-2 custom-scrollbar">
                      {activeDemands.map((dem) => {
                        const ageInDays = currentSimulatedDays - dem.daysAgoSimulated;
                        const daysLeft = 5 - ageInDays;
                        
                        return (
                          <div
                            key={dem.id}
                            className="min-w-[280px] max-w-[300px] bg-sky-50 border border-sky-100 rounded-2xl p-4 flex flex-col justify-between shadow-sm shrink-0 relative overflow-hidden"
                          >
                            <div className="absolute top-0 right-0">
                              <span className="text-[9px] bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-bl-xl uppercase tracking-wider">
                                {daysLeft <= 1 ? 'Último día' : `Expira en ${daysLeft}d`}
                              </span>
                            </div>

                            <div className="space-y-2 pt-1">
                              <div className="flex items-center gap-1 text-[11px] text-sky-800 font-semibold">
                                <span className="material-symbols-outlined text-xs">location_on</span>
                                <span>{dem.location}</span>
                                <span className="mx-1">•</span>
                                <span>Por {dem.createdBy}</span>
                              </div>
                              <p className="font-display font-semibold text-slate-800 text-sm leading-snug line-clamp-2">
                                "{dem.title}"
                              </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-sky-100/60 flex items-center justify-between text-xs text-slate-500">
                              <span className="font-mono text-[10px]">Pizarra de Frías</span>
                              <button
                                onClick={() => alert(`Propuesta de servicio conectada con ${dem.createdBy}!`)}
                                className="bg-sky-600 text-white font-medium px-2.5 py-1 rounded-lg"
                              >
                                Conectar
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Ofertas Recientes Feed Grid */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-lg text-slate-800 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-blue-700 text-xl">shopping_bag</span>
                      <span>Ofertas Locales</span>
                    </h2>
                    <span className="text-xs text-slate-500 font-semibold bg-slate-100 px-2.5 py-1 rounded-full">
                      {filteredOffers.length} {filteredOffers.length === 1 ? 'oferta' : 'ofertas'}
                    </span>
                  </div>

                  {filteredOffers.length === 0 ? (
                    <div className="bg-white rounded-3xl p-8 text-center border border-slate-150 shadow-[0_4px_25px_rgba(0,0,0,0.03)] max-w-md mx-auto space-y-4">
                      <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                        <span className="material-symbols-outlined text-3xl">sentiment_dissatisfied</span>
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-display font-extrabold text-slate-800 text-base">No se encontraron coincidencias</h4>
                        <p className="text-slate-500 text-xs leading-relaxed">
                          No pudimos hallar resultados para su búsqueda{searchQuery ? <span> de <b>"{searchQuery}"</b></span> : ''}. Pruebe con otra palabra clave o regrese al inicio de la aplicación.
                        </p>
                      </div>
                      <div className="flex gap-2 justify-center pt-2">
                        <button
                          onClick={() => {
                            setSearchQuery('');
                            setSelectedCategory(null);
                          }}
                          className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                          Limpiar Filtros
                        </button>
                        <button
                          onClick={onGoHome}
                          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                          Volver al Home
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {filteredOffers.map((off) => {
                        const merchant = getMerchantDetails(off.oId);
                        const isPremium = merchant?.plan === 'Premium';
                        
                        return (
                          <article
                            key={off.id}
                            onClick={() => setShowContactModal(off)}
                            className="bg-white rounded-2xl overflow-hidden shadow-[0_4px_15px_rgba(0,0,0,0.03)] border border-slate-100 hover:shadow-md hover:border-slate-200 transition-all duration-300 group cursor-pointer flex flex-col justify-between"
                          >
                            <div>
                              {/* Image container */}
                              <div className="relative h-44 overflow-hidden bg-slate-100">
                                <img
                                  src={off.imageUrl}
                                  alt={off.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                {isPremium && (
                                  <span className="absolute top-3 left-3 bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-0.5 shadow-sm">
                                    <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                    <span>RECOMENDADO</span>
                                  </span>
                                )}
                                <span className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-sm text-slate-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full shadow-sm">
                                  {off.category}
                                </span>
                              </div>

                              {/* Info body */}
                              <div className="p-4 space-y-1.5">
                                <div className="flex justify-between items-start gap-2">
                                  <h3 className="font-display font-bold text-base text-slate-800 line-clamp-2 leading-snug group-hover:text-blue-700 transition-colors">
                                    {off.title}
                                  </h3>
                                </div>

                                <div className="flex items-center gap-1 text-slate-500 text-xs">
                                  <span className="material-symbols-outlined text-sm">storefront</span>
                                  <span className="font-medium truncate">{merchant?.name}</span>
                                </div>

                                <div className="flex items-center gap-1 text-slate-400 text-xs">
                                  <span className="material-symbols-outlined text-sm">location_on</span>
                                  <span className="truncate">{merchant?.location}</span>
                                </div>
                              </div>
                            </div>

                            {/* Price and CTA */}
                            <div className="px-4 pb-4 pt-1 flex justify-between items-center border-t border-slate-50/80">
                              <span className="font-display font-extrabold text-base text-blue-700">
                                {off.price}
                              </span>
                              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 group-hover:bg-blue-700 group-hover:text-white px-2.5 py-1.5 rounded-xl transition-all flex items-center gap-0.5">
                                <span>Ver Comercio</span>
                                <span className="material-symbols-outlined text-xs">arrow_forward</span>
                              </span>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {/* Floating Action Button (FAB) for posting "Busco algo" (Hidden if browsing as merchant or in profile view) */}
      {!isMerchantNavigation && activeSubTab === 'feed' && (
        <button
          onClick={() => setShowAddDemandModal(true)}
          className="fixed bottom-24 right-6 w-14 h-14 bg-blue-700 hover:bg-blue-800 text-white rounded-full shadow-[0_8px_25px_rgba(0,61,155,0.25)] flex items-center justify-center active:scale-90 transition-transform z-40 group"
          title="Publicar búsqueda"
        >
          <span className="material-symbols-outlined text-3xl font-bold">add</span>
          <span className="absolute right-16 bg-slate-900 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity shadow-lg whitespace-nowrap">
            Publicar Busco Algo
          </span>
        </button>
      )}

      {/* MODAL: Post "Busco Algo" demand */}
      <AnimatePresence>
        {showAddDemandModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddDemandModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-100 relative z-10"
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-700 bg-blue-50 p-1.5 rounded-lg font-bold">campaign</span>
                  <h3 className="font-display font-bold text-lg text-slate-800">Anunciar lo que buscas</h3>
                </div>
                <button
                  onClick={() => setShowAddDemandModal(false)}
                  className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handlePostDemand} className="space-y-4">
                <p className="text-slate-500 text-xs leading-relaxed">
                  ¿Buscas un electricista, costurera o pan casero? Publícalo de forma gratuita. Los comercios locales podrán ver tu demanda y contactarte. Tu post vencerá automáticamente a los 5 días.
                </p>

                {moderationError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex gap-2"
                  >
                    <span className="material-symbols-outlined text-red-600 text-base shrink-0">gavel</span>
                    <span className="font-medium leading-normal">{moderationError}</span>
                  </motion.div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">¿Qué necesitas? (Ej: Busco tortas temáticas...)</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={100}
                    value={demandTitle}
                    onChange={(e) => setDemandTitle(e.target.value)}
                    placeholder="Escribe de forma clara y directa tu pedido..."
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 block">Tu Nombre</label>
                    <input
                      type="text"
                      required
                      value={demandCreator}
                      onChange={(e) => setDemandCreator(e.target.value)}
                      placeholder="Ej: Sofía"
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 block">Tu Barrio / Zona</label>
                    <input
                      type="text"
                      required
                      value={demandLocation}
                      onChange={(e) => setDemandLocation(e.target.value)}
                      placeholder="Ej: Barrio Centro"
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">publish</span>
                  <span>Publicar en la Pizarra</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Connect with Business details */}
      <AnimatePresence>
        {showContactModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowContactModal(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            {(() => {
              const merchant = getMerchantDetails(showContactModal.oId);
              const isPremium = merchant?.plan === 'Premium';

              return (
                <motion.div
                  initial={{ scale: 0.95, opacity: 0, y: 15 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 15 }}
                  className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 relative z-10"
                >
                  {/* Top image header */}
                  <div className="relative h-48 bg-slate-100">
                    <img
                      src={showContactModal.imageUrl}
                      alt={showContactModal.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => setShowContactModal(null)}
                      className="absolute top-3 right-3 w-8 h-8 bg-slate-900/60 backdrop-blur-md rounded-full flex items-center justify-center text-white hover:bg-slate-900 transition-colors"
                    >
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                    <span className="absolute bottom-3 left-3 bg-blue-900/90 text-white text-xs font-bold px-3 py-1 rounded-lg">
                      {showContactModal.category}
                    </span>
                  </div>

                  {/* Body content */}
                  <div className="p-6 space-y-6">
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-4">
                        <h3 className="font-display font-extrabold text-xl text-slate-800">
                          {showContactModal.title}
                        </h3>
                        <span className="font-display font-extrabold text-lg text-blue-700 shrink-0 bg-blue-50 px-2.5 py-1 rounded-xl">
                          {showContactModal.price}
                        </span>
                      </div>
                    </div>

                    {/* Merchant card */}
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-200 border-2 border-slate-200 shadow-sm">
                          <img
                            src={merchant?.avatar}
                            alt={merchant?.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-display font-bold text-sm text-slate-800">{merchant?.name}</h4>
                            {isPremium && (
                              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                                <span>PREMIUM</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">{merchant?.rubro} • {merchant?.location}</p>
                        </div>
                      </div>
                    </div>

                    {/* Direct Contact Rules Warning (Eliminate Caos) */}
                    <div className="space-y-3">
                      <div className="p-3 bg-amber-50/70 text-amber-900 border border-amber-100 rounded-xl text-xs flex gap-2">
                        <span className="material-symbols-outlined text-base mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                        <span><b>Acuerdo Directo:</b> MicroHub te conecta directamente sin intermediarios. No procesamos cobros ni comisiones para eliminar el caos de las redes.</span>
                      </div>

                      {/* Contact Channels */}
                      <div className="space-y-2.5 pt-1">
                        <a
                          href={`https://wa.me/5493854123456?text=Hola%20${merchant?.name},%20vi%20tu%20oferta%20de%20"${showContactModal.title}"%20en%20MicroHub%20y%20me%20interesa!`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2.5 w-full py-3 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl text-sm font-bold shadow-sm transition-all active:scale-[0.98]"
                        >
                          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.478 2.029 14.015.998 12.006.998 6.572.998 2.148 5.368 2.144 10.796c-.001 1.636.452 3.223 1.31 4.604l-.997 3.639 3.73-.967l.15.089z" />
                          </svg>
                          <span>Enviar WhatsApp al Comercio</span>
                        </a>

                        <div className="grid grid-cols-2 gap-2.5">
                          <a
                            href={`mailto:${merchant?.email}?subject=Interés en ${showContactModal.title} - MicroHub`}
                            className="flex items-center justify-center gap-1.5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">mail</span>
                            <span>Enviar Email</span>
                          </a>
                          <a
                            href="tel:+5493854123456"
                            className="flex items-center justify-center gap-1.5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                          >
                            <span className="material-symbols-outlined text-sm">call</span>
                            <span>Llamar por Teléfono</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })()}
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Local Merchant Profile & Appointment Booking */}
      <AnimatePresence>
        {selectedMerchantProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedMerchantProfile(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 relative z-10"
            >
              {/* Header */}
              <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-700 text-xl">storefront</span>
                  <h3 className="font-display font-extrabold text-sm text-slate-800">Perfil del Profesional</h3>
                </div>
                <button
                  onClick={() => setSelectedMerchantProfile(null)}
                  className="w-8 h-8 rounded-full hover:bg-slate-200 text-slate-400 flex items-center justify-center transition-colors"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Profile Overview */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 shrink-0 shadow-sm">
                    <img
                      src={selectedMerchantProfile.avatar}
                      alt={selectedMerchantProfile.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-display font-extrabold text-base text-slate-800 leading-tight">
                        {selectedMerchantProfile.name}
                      </h4>
                      {selectedMerchantProfile.plan === 'Premium' && (
                        <span className="bg-emerald-100 text-emerald-800 text-[9px] font-extrabold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                          <span>PREMIUM</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-blue-700 font-bold mt-0.5">{selectedMerchantProfile.rubro}</p>
                    <p className="text-xs text-slate-400 font-medium flex items-center gap-1 mt-1">
                      <span className="material-symbols-outlined text-xs">location_on</span>
                      <span>{selectedMerchantProfile.location}</span>
                    </p>
                  </div>
                </div>

                {/* Google Calendar Booking options for Premium merchants */}
                {selectedMerchantProfile.plan === 'Premium' ? (
                  <div className="space-y-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-emerald-600">calendar_month</span>
                      <h5 className="font-display font-bold text-xs text-slate-800">Agendar Turno Online (Google Calendar)</h5>
                    </div>

                    {appointmentSuccess ? (
                      <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-2 text-center animate-fade-in">
                        <span className="material-symbols-outlined text-emerald-600 text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                        <h6 className="font-bold text-xs text-emerald-900">¡Turno Reservado con Éxito!</h6>
                        <p className="text-[11px] text-emerald-800 leading-relaxed">
                          La cita para el día <b>{appointmentDate}</b> a las <b>{appointmentTime} hs</b> ha sido confirmada y sincronizada directamente en la agenda de <b>{selectedMerchantProfile.name}</b>.
                        </p>
                        <button
                          onClick={() => setAppointmentSuccess(false)}
                          className="mt-2 text-xs text-emerald-700 font-bold hover:underline"
                        >
                          Agendar otra consulta
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!appointmentDate || !appointmentTime) {
                            alert('Por favor selecciona fecha y horario');
                            return;
                          }
                          setAppointmentSuccess(true);
                          if (onLogMessage) {
                            onLogMessage(`Cliente reservó cita con el profesional Premium ${selectedMerchantProfile.name} para el ${appointmentDate} a las ${appointmentTime} hs.`, 'success');
                          }
                        }}
                        className="space-y-3"
                      >
                        <div className="grid grid-cols-2 gap-2">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500">Fecha solicitada</label>
                            <input
                              type="date"
                              required
                              value={appointmentDate}
                              onChange={(e) => setAppointmentDate(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500">Horario</label>
                            <input
                              type="time"
                              required
                              value={appointmentTime}
                              onChange={(e) => setAppointmentTime(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500"
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500">Motivo de consulta / Comentario</label>
                          <textarea
                            required
                            placeholder="Ej: Odontología general, consulta preventiva, urgencia local..."
                            rows={2}
                            onChange={(e) => {}}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:border-blue-500 resize-none"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                        >
                          <span className="material-symbols-outlined text-sm">schedule_send</span>
                          <span>Confirmar Turno en Calendario</span>
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl space-y-2 text-xs text-blue-800">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="material-symbols-outlined text-sm">info</span>
                      <span>Sincronización Premium Exclusiva</span>
                    </div>
                    <p className="leading-relaxed text-[11px]">
                      Este profesional cuenta con el Plan Básico. Para agendar un turno, contáctelo directamente por teléfono o WhatsApp a continuación.
                    </p>
                  </div>
                )}

                {/* Contact Channels */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-600">contact_phone</span>
                    <h5 className="font-display font-bold text-xs text-slate-800">Canales de Comunicación</h5>
                  </div>

                  <div className="space-y-2">
                    <a
                      href={`https://wa.me/5493854123456?text=Hola%20${selectedMerchantProfile.name},%20vi%20tu%20perfil%20en%20MicroHub!`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full py-2.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.478 2.029 14.015.998 12.006.998 6.572.998 2.148 5.368 2.144 10.796c-.001 1.636.452 3.223 1.31 4.604l-.997 3.639 3.73-.967l.15.089z" />
                      </svg>
                      <span>Enviar WhatsApp Directo</span>
                    </a>

                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`mailto:${selectedMerchantProfile.email}?subject=Consulta desde la Cartelera de MicroHub`}
                        className="flex items-center justify-center gap-1.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">mail</span>
                        <span>Enviar Email</span>
                      </a>
                      <a
                        href="tel:+5493854123456"
                        className="flex items-center justify-center gap-1.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">call</span>
                        <span>Llamar</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Edit an existing "Busco Algo" demand */}
      <AnimatePresence>
        {editingDemand && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingDemand(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-100 relative z-10"
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-700 bg-blue-50 p-1.5 rounded-lg font-bold">edit</span>
                  <h3 className="font-display font-bold text-lg text-slate-800">Editar publicación</h3>
                </div>
                <button
                  onClick={() => setEditingDemand(null)}
                  className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editTitle.trim() || !editLocation.trim() || !editingDemand) return;

                  const titleCheck = checkContentModeration(editTitle);
                  const locCheck = checkContentModeration(editLocation);
                  if (!titleCheck.isValid || !locCheck.isValid) {
                    const offender = !titleCheck.isValid ? titleCheck.matchedTerm : locCheck.matchedTerm;
                    setModerationError(`La edición fue bloqueada automáticamente por contener lenguaje ofensivo, obsceno, agresivo o de índole sexual ("${offender}"). Por favor, revisa tus palabras.`);
                    return;
                  }

                  await editDemand(editingDemand.id, editTitle, editLocation);
                  if (onLogMessage) {
                    onLogMessage(`Publicación "${editingDemand.title}" editada con éxito por el usuario.`, 'success');
                  }
                  setEditingDemand(null);
                  setModerationError(null);
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">¿Qué necesitas?</label>
                  <textarea
                    required
                    rows={3}
                    maxLength={100}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">Tu Barrio / Zona</label>
                  <input
                    type="text"
                    required
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  <span>Guardar Cambios</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
