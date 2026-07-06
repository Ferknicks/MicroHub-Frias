/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { checkContentModeration, checkImageModeration } from '../utils';
import { useSupabase } from '../context/SupabaseContext';
import {
  connectGoogleCalendar,
  getCalendarAccessToken,
  disconnectGoogleCalendar,
  createCalendarEvent,
  fetchUpcomingEvents
} from '../lib/googleCalendar';

interface OfertanteDashboardProps {
  currentMerchantId: string;
  onLogMessage: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
  onGoHome: () => void;
  resetKey?: number;
}

export default function OfertanteDashboard({
  currentMerchantId,
  onLogMessage,
  onGoHome,
  resetKey,
}: OfertanteDashboardProps) {
  const {
    categories,
    offers,
    ofertantes,
    demands,
    addOffer,
    toggleOfferPause,
    updateMerchantProfile,
    simulateMercadoPagoPayment,
    addCategory,
  } = useSupabase();

  // Navigation & Local State Toggles
  const [activeSubTab, setActiveSubTab] = useState<'inicio' | 'ofertas' | 'clientes' | 'perfil'>('inicio');
  const merchant = ofertantes.find((o) => o.id === currentMerchantId) || ofertantes[0];

  // Component UI States
  const [showAddOfferModal, setShowAddOfferModal] = useState(false);
  const [showEditRubroModal, setShowEditRubroModal] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Rubro/Category Form States
  const [selectedRubro, setSelectedRubro] = useState(merchant?.rubro || '');
  const [customRubroText, setCustomRubroText] = useState('');

  // Profile Avatar Editing states
  const [editedAvatar, setEditedAvatar] = useState(merchant?.avatar || '');

  useEffect(() => {
    if (merchant) {
      setSelectedRubro(merchant.rubro);
      setEditedAvatar(merchant.avatar);
    }
  }, [merchant?.id, merchant?.rubro, merchant?.avatar]);

  useEffect(() => {
    if (resetKey !== undefined && resetKey > 0) {
      setShowAddOfferModal(false);
      setShowEditRubroModal(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [resetKey]);

  // Offer Creation States
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferPrice, setNewOfferPrice] = useState('');
  const [newOfferCategory, setNewOfferCategory] = useState('');
  const [newOfferImage, setNewOfferImage] = useState('');

  // Moderation States
  const [offerModerationError, setOfferModerationError] = useState<string | null>(null);
  const [profileModerationError, setProfileModerationError] = useState<string | null>(null);

  // Get offers created by this merchant
  const merchantOffers = offers.filter((o) => o.oId === merchant.id);

  // Google Calendar Integration States
  const [isCalConnected, setIsCalConnected] = useState(!!getCalendarAccessToken());
  const [calEvents, setCalEvents] = useState<any[]>([]);
  const [calLoading, setCalLoading] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);
  const [calSuccess, setCalSuccess] = useState<string | null>(null);

  // Google Maps Integration States (persisted in Supabase via merchant.mapsLink / merchant.location)
  const [mapsPlaceLink, setMapsPlaceLink] = useState(merchant?.mapsLink || '');
  const [mapsAddress, setMapsAddress] = useState(merchant?.location || '');
  const [showMapsForm, setShowMapsForm] = useState(false);
  const [showMapsWizard, setShowMapsWizard] = useState(false);
  const isMapsConnected = !!merchant?.mapsLink;

  // Sync maps form fields with merchant's data from Supabase when merchant changes
  useEffect(() => {
    if (merchant) {
      setMapsPlaceLink(merchant.mapsLink || '');
      setMapsAddress(merchant.location);
    }
  }, [merchant?.id, merchant?.location, merchant?.mapsLink]);

  // Form states for calendar booking
  const [calPatientName, setCalPatientName] = useState('');
  const [calDescription, setCalDescription] = useState('');
  const [calDate, setCalDate] = useState('');
  const [calTime, setCalTime] = useState('');
  const [calDuration, setCalDuration] = useState(30);

  useEffect(() => {
    if (isCalConnected) {
      loadCalendarEvents();
    }
  }, [isCalConnected]);

  const loadCalendarEvents = async () => {
    try {
      const events = await fetchUpcomingEvents();
      setCalEvents(events);
    } catch (e) {
      console.error(e);
    }
  };

  const handleConnectCalendar = async () => {
    setCalError(null);
    setCalSuccess(null);
    setCalLoading(true);
    try {
      const res = await connectGoogleCalendar();
      if (res) {
        setIsCalConnected(true);
        onLogMessage(`Google Calendar conectado exitosamente para: ${merchant.name}`, 'success');
      }
    } catch (e: any) {
      console.error(e);
      setCalError(e.message || 'Error al conectar con Google Calendar');
      onLogMessage(`Error al conectar Google Calendar: ${e.message}`, 'error');
    } finally {
      setCalLoading(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    await disconnectGoogleCalendar();
    setIsCalConnected(false);
    setCalEvents([]);
    setCalSuccess(null);
    onLogMessage(`Google Calendar desconectado para: ${merchant.name}`, 'info');
  };

  const handleScheduleEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calPatientName.trim() || !calDescription.trim() || !calDate || !calTime) {
      setCalError('Por favor, completa todos los campos del turno.');
      return;
    }

    setCalError(null);
    setCalSuccess(null);
    setCalLoading(true);

    try {
      await createCalendarEvent({
        patientName: calPatientName,
        serviceDescription: calDescription,
        date: calDate,
        time: calTime,
        durationMinutes: calDuration
      });

      setCalSuccess(`¡Turno de ${calPatientName} agendado con éxito en tu Google Calendar!`);
      onLogMessage(`Turno agendado para: ${calPatientName} (${calDescription}) el ${calDate} a las ${calTime}`, 'success');
      
      // Reset form
      setCalPatientName('');
      setCalDescription('');
      setCalDate('');
      setCalTime('');
      setCalDuration(30);

      // Reload upcoming events list
      await loadCalendarEvents();
    } catch (e: any) {
      console.error(e);
      setCalError(e.message || 'Error al agendar turno.');
      onLogMessage(`Error al agendar turno en Calendar: ${e.message}`, 'error');
    } finally {
      setCalLoading(false);
    }
  };

  // Handle simulated Mercado Pago payment
  const handleMercadoPagoPayment = async () => {
    setIsPaying(true);
    onLogMessage(`Simulación Mercado Pago iniciada por: ${merchant.name}`, 'info');

    try {
      await simulateMercadoPagoPayment(merchant.id);
      setIsPaying(false);
      setPaymentSuccess(true);
      onLogMessage(`Pago de suscripción confirmado con éxito para: ${merchant.name}`, 'success');

      setTimeout(() => {
        setPaymentSuccess(false);
      }, 1500);
    } catch (err: any) {
      console.error(err);
      setIsPaying(false);
      onLogMessage(`Error al aplicar pago en Supabase: ${err.message}`, 'error');
    }
  };

  // Handle Offer Submission
  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferTitle.trim() || !newOfferPrice.trim() || !newOfferCategory) return;

    // Moderation checks
    const titleCheck = checkContentModeration(newOfferTitle);
    const imgCheck = checkImageModeration(newOfferImage);

    if (!titleCheck.isValid) {
      setOfferModerationError(`El título de la oferta contiene vocabulario no permitido o inapropiado ("${titleCheck.matchedTerm}").`);
      onLogMessage(`MODERACIÓN: Creación de oferta bloqueada a "${merchant.name}" por título indebido: "${titleCheck.matchedTerm}"`, 'error');
      return;
    }

    if (newOfferImage.trim() && !imgCheck.isValid) {
      setOfferModerationError(`La URL de la imagen contiene términos indebidos o sugerentes ("${imgCheck.matchedTerm}").`);
      onLogMessage(`MODERACIÓN: Imagen de oferta bloqueada a "${merchant.name}" por URL indebida: "${imgCheck.matchedTerm}"`, 'error');
      return;
    }

    // Default placeholder images matching the categories if none provided
    const defaultImage = newOfferImage.trim() || 'https://lh3.googleusercontent.com/aida-public/AB6AXuAH5krPkp3zEj4tBmAHPWLwg0STj7cPWMLXGgIJYbApUNkKAtn3_FyMsgJsmAmO2g5O-Qo_3_Ju9j5wVhW0wI_F-0mMHGuoFsm46QbJaA-Ho1qeUFgr6giWS5_IhwsoShgV8JSqY27v-ERj9Kpo3JrEvdna9SpaEjOaIto9GfxxyJK4omQ1P1xE8HnRe7l_aQgZyRJgSTelMu4jHp59Ee2Aw5b2xQFmB2socoTkWvZUTeFHGALHePdvQz20LJaAwBgUy8B286p_Ajk';

    await addOffer(newOfferTitle, newOfferCategory, newOfferPrice, defaultImage);
    onLogMessage(`Nueva oferta publicada por ${merchant.name}: "${newOfferTitle}" en rubro ${newOfferCategory}`, 'success');

    // Reset Form
    setNewOfferTitle('');
    setNewOfferPrice('');
    setNewOfferCategory('');
    setNewOfferImage('');
    setOfferModerationError(null);
    setShowAddOfferModal(false);
  };

  // Handle custom rubro/category registration ("Otro") and profile update
  const handleUpdateRubro = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Moderation checks
    const avatarCheck = checkImageModeration(editedAvatar);
    if (!avatarCheck.isValid) {
      setProfileModerationError(`La imagen de perfil seleccionada o pegada contiene términos inapropiados ("${avatarCheck.matchedTerm}").`);
      onLogMessage(`MODERACIÓN: Cambio de avatar bloqueado a "${merchant.name}" por URL sugerente: "${avatarCheck.matchedTerm}"`, 'error');
      return;
    }

    let finalRubro = selectedRubro;
    if (selectedRubro === 'Otro') {
      const manualCategory = customRubroText.trim();
      if (!manualCategory) return;

      const rubroCheck = checkContentModeration(manualCategory);
      if (!rubroCheck.isValid) {
        setProfileModerationError(`La nueva categoría ingresada contiene palabras no permitidas o agresivas ("${rubroCheck.matchedTerm}").`);
        onLogMessage(`MODERACIÓN: Creación de rubro personalizado bloqueada a "${merchant.name}" por términos indebidos: "${rubroCheck.matchedTerm}"`, 'error');
        return;
      }

      // Inject dynamically in the system categories!
      await addCategory(manualCategory);
      finalRubro = manualCategory;
      onLogMessage(`Comercio "${merchant.name}" registró nueva categoría específica: "${manualCategory}"`, 'success');
    } else {
      onLogMessage(`Comercio "${merchant.name}" actualizó su rubro a: "${selectedRubro}"`, 'info');
    }

    await updateMerchantProfile(merchant.id, finalRubro, editedAvatar);
    setProfileModerationError(null);
    setShowEditRubroModal(false);
    setCustomRubroText('');
  };

  // Active demands
  const activeDemands = demands.slice(0, 3); // show top 3 local requests

  return (
    <div className="min-h-screen pb-24 bg-slate-50 font-sans relative">
      
      {/* 1. TOP BANNER: Stitch Orange Warning Banner for Grace Period (gracia) */}
      {merchant.status === 'gracia' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 sticky top-0 z-40 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-amber-600 animate-pulse font-bold">warning</span>
            <div>
              <p className="font-display font-bold text-xs text-amber-800 leading-tight">Plan Vencido (Período de Gracia)</p>
              <p className="text-[11px] text-amber-600 font-medium">Tu cuenta será suspendida y oculta al público en menos de 24 horas.</p>
            </div>
          </div>
          <button
            onClick={handleMercadoPagoPayment}
            className="bg-amber-700 hover:bg-amber-800 text-white px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors active:scale-95 whitespace-nowrap shadow-sm"
          >
            Pagar ahora
          </button>
        </div>
      )}

      {/* Main header block */}
      <header className="bg-white border-b border-slate-100 py-4 px-4 sticky top-0 z-30 shadow-[0_2px_15px_rgba(0,0,0,0.02)]">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div onClick={onGoHome} className="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity" title="Volver al Inicio">
            <span className="material-symbols-outlined text-blue-700 text-3xl font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>hub</span>
            <h1 className="font-display font-extrabold text-xl tracking-tight text-blue-900">MicroHub Business</h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs bg-blue-100 text-blue-800 font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">storefront</span>
              <span>Portal Comercio</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main dashboard content container (Gets blurred/disabled if locked) */}
      <main className={`max-w-3xl mx-auto px-4 py-6 space-y-6 transition-all duration-300 ${merchant.status === 'bloqueado' ? 'filter blur-sm pointer-events-none select-none' : ''}`}>
        
        {/* Business Identity Card */}
        <section className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-5">
          <div className="flex justify-between items-start gap-4">
            <div className="flex items-center gap-3.5">
              <div 
                onClick={() => {
                  setSelectedRubro(merchant.rubro);
                  setShowEditRubroModal(true);
                }}
                className="w-14 h-14 rounded-full overflow-hidden bg-slate-100 border-2 border-slate-200 relative group cursor-pointer shrink-0"
                title="Editar foto de perfil"
              >
                <img src={merchant.avatar} alt={merchant.name} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="material-symbols-outlined text-white text-base">edit</span>
                </div>
              </div>
              <div>
                <h2 className="font-display font-extrabold text-xl text-slate-800 flex items-center gap-2">
                  {merchant.name}
                </h2>
                <div className="flex items-center gap-1.5 text-slate-500 text-xs mt-0.5">
                  <span className="material-symbols-outlined text-sm">storefront</span>
                  <span className="font-medium">{merchant.rubro}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-400 font-medium">{merchant.location}</span>
                </div>
              </div>
            </div>

            {/* Plan and Status badges */}
            <div className="flex flex-col items-end gap-1.5">
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider flex items-center gap-0.5 ${
                merchant.status === 'activo'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}>
                <span className="material-symbols-outlined text-[12px] font-bold">stars</span>
                <span>Plan {merchant.plan}</span>
              </span>
              <button
                onClick={() => {
                  setSelectedRubro(merchant.rubro);
                  setShowEditRubroModal(true);
                }}
                className="text-xs text-blue-700 font-semibold hover:underline flex items-center gap-0.5"
              >
                <span className="material-symbols-outlined text-sm">edit</span>
                <span>Editar Perfil</span>
              </button>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div className="bg-slate-50/75 p-3.5 rounded-xl border border-slate-100/50">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Vistas de hoy</span>
              <p className="font-display font-extrabold text-2xl text-blue-900 mt-0.5">{merchant.viewsToday}</p>
            </div>
            <div className="bg-slate-50/75 p-3.5 rounded-xl border border-slate-100/50">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pedidos Recibidos</span>
              <p className="font-display font-extrabold text-2xl text-emerald-800 mt-0.5">+{merchant.newOrders}</p>
            </div>
          </div>

          {/* Quick Access to Main Feed (Comprador Mode) */}
          <div className="pt-2">
            <button
              onClick={onGoHome}
              className="w-full flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100/80 hover:border-blue-200 hover:from-blue-100/50 hover:to-indigo-100/50 transition-all rounded-xl p-3 cursor-pointer group shadow-sm"
              title="Ir al feed principal, explorar categorías y servicios locales"
            >
              <div className="flex items-center gap-2.5 text-left">
                <span className="material-symbols-outlined text-blue-700 bg-white p-2 rounded-lg text-lg shadow-sm">newspaper</span>
                <div>
                  <p className="text-xs font-bold text-slate-800">Ver Cartelera de Servicios & Necesidades</p>
                  <p className="text-[10px] text-slate-500 font-semibold">Explora categorías, publicaciones de vecinos y busca otros comercios</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-blue-700 group-hover:translate-x-0.5 transition-transform text-sm font-bold">arrow_forward</span>
            </button>
          </div>
        </section>

        {/* Client Demands Alerts (Pizarra de vecinos) */}
        <section className="space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-blue-700 text-xl font-bold">campaign</span>
              <span>Demandas Recientes de Vecinos</span>
            </h3>
            <span className="text-xs text-slate-400 font-medium">Ver todas</span>
          </div>

          <div className="flex overflow-x-auto gap-4 pb-2 no-scrollbar">
            {activeDemands.map((dem) => (
              <div
                key={dem.id}
                className="min-w-[270px] max-w-[280px] bg-slate-100 border border-slate-200/60 rounded-xl p-4 flex flex-col justify-between shadow-sm shrink-0"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                    <span className="material-symbols-outlined text-[12px]">location_on</span>
                    <span>{dem.location}</span>
                  </div>
                  <p className="font-display font-bold text-slate-700 text-xs leading-normal">
                    "{dem.title}"
                  </p>
                </div>
                <button
                  onClick={() => alert(`Propuesta enviada a ${dem.createdBy} por "${dem.title}"!`)}
                  className="mt-3 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                >
                  Enviar Propuesta
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Offer Manager Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-blue-700 text-xl font-bold">list_alt</span>
              <span>Gestor de Ofertas</span>
            </h3>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full font-medium">
              {merchantOffers.length} publicadas
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Upload Offer Button Card */}
            <button
              onClick={() => setShowAddOfferModal(true)}
              className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 bg-white hover:bg-slate-50/80 transition-all flex flex-col items-center justify-center gap-2 group cursor-pointer shadow-sm active:scale-[0.98]"
            >
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-700 group-hover:scale-110 transition-transform flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined text-2xl font-bold">photo_camera</span>
              </div>
              <span className="font-display font-bold text-xs text-blue-900">Subir Oferta</span>
              <span className="text-[10px] text-slate-400">Imagen y Precio</span>
            </button>

            {/* Merchant Offers Cards list */}
            {merchantOffers.map((off) => (
              <div
                key={off.id}
                className="aspect-square bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col justify-between group relative"
              >
                <div className="h-2/3 relative bg-slate-50">
                  <img src={off.imageUrl} alt={off.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  
                  {/* Status Overlay Toggle */}
                  <button
                    onClick={() => toggleOfferPause(off.id)}
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider ${
                      off.isPaused
                        ? 'bg-slate-600 text-white'
                        : 'bg-emerald-700 text-white'
                    }`}
                    title={off.isPaused ? "Reactivar oferta" : "Pausar oferta"}
                  >
                    {off.isPaused ? 'PAUSADA' : 'ACTIVA'}
                  </button>
                </div>

                <div className="p-3 bg-white flex flex-col justify-end">
                  <span className="text-xs font-bold text-slate-700 truncate block leading-tight">{off.title}</span>
                  <div className="flex justify-between items-center mt-1">
                    <span className="font-display font-extrabold text-sm text-blue-700">{off.price}</span>
                    <button
                      onClick={() => toggleOfferPause(off.id)}
                      className="text-[10px] font-bold text-slate-400 hover:text-blue-700"
                    >
                      {off.isPaused ? 'Activar' : 'Pausar'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Weekly stats bar */}
        <section className="bg-white rounded-2xl p-5 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-4">
          <h3 className="font-display font-bold text-sm text-slate-800">Rendimiento Semanal (Vistas)</h3>
          <div className="h-28 w-full flex items-end justify-between gap-2 px-1">
            <div className="w-full bg-slate-100 rounded-t-lg h-[40%] text-center"></div>
            <div className="w-full bg-slate-100 rounded-t-lg h-[65%]"></div>
            <div className="w-full bg-blue-700 rounded-t-lg h-[90%]"></div>
            <div className="w-full bg-slate-100 rounded-t-lg h-[55%]"></div>
            <div className="w-full bg-slate-100 rounded-t-lg h-[75%]"></div>
            <div className="w-full bg-slate-100 rounded-t-lg h-[45%]"></div>
            <div className="w-full bg-slate-100 rounded-t-lg h-[80%]"></div>
          </div>
          <div className="flex justify-between font-mono text-[9px] text-slate-400 font-bold px-1.5">
            <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
          </div>
        </section>

        {/* Google Calendar Turnos Module */}
        <section className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-5">
          <div className="flex justify-between items-start gap-4">
            <div>
              <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-700 text-xl font-bold">calendar_month</span>
                <span>Agenda de Turnos y Visitas</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Sincroniza tus citas profesionales directamente con tu Google Calendar personal o de negocios.
              </p>
            </div>
            {merchant.plan === 'Premium' ? (
              <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Premium Activo
              </span>
            ) : (
              <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Básico (Limitado)
              </span>
            )}
          </div>

          {merchant.plan !== 'Premium' ? (
            /* Teaser upgrade section for non-premium merchants */
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display font-bold text-sm text-slate-700 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-500 text-lg">workspace_premium</span>
                  <span>¡Vincula tu Google Calendar con el Plan Premium!</span>
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed max-w-md">
                  Los profesionales de salud, odontología, técnicos e instructores que usan el Plan Premium pueden conectar su agenda y programar turnos para sus clientes al instante.
                </p>
              </div>
              <button 
                onClick={() => {
                  alert('Para mejorar tu plan, contacta al administrador o realiza el upgrade simulado en Mercado Pago.');
                }}
                className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all self-start md:self-center cursor-pointer"
              >
                Saber más
              </button>
            </div>
          ) : (
            /* Real Google Calendar Section */
            <div className="space-y-5">
              {!isCalConnected ? (
                /* Unconnected View */
                <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-100 flex flex-col items-center text-center space-y-4">
                  <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                    <span className="material-symbols-outlined text-blue-700 text-2xl font-bold">sync</span>
                  </div>
                  <div className="space-y-1">
                    <p className="font-display font-bold text-sm text-slate-800">Vincula tu Cuenta de Google</p>
                    <p className="text-xs text-slate-500 max-w-sm">
                      Conecta de forma segura tu cuenta para escribir turnos de pacientes o clientes directamente en tu Google Calendar personal.
                    </p>
                  </div>

                  {calError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex gap-2 max-w-md">
                      <span className="material-symbols-outlined text-red-600 text-base shrink-0">error</span>
                      <span className="font-medium text-left leading-normal">{calError}</span>
                    </div>
                  )}

                  <button
                    onClick={handleConnectCalendar}
                    disabled={calLoading}
                    className="bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2.5 transition-all duration-150 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    {calLoading ? (
                      <span className="w-4 h-4 border-2 border-slate-300 border-t-slate-700 rounded-full animate-spin"></span>
                    ) : (
                      <img src="https://lh3.googleusercontent.com/COxitSg0COsc4wS8SDt6z2O8pQMAnOCFGgTOat0tGCxKqJOH77z98t7HC6v97zgAEit9DLomH9KBJA9SY7S1CGAtb25mX7M" alt="Google Logo" className="w-4 h-4 object-contain" />
                    )}
                    <span>Iniciar sesión con Google</span>
                  </button>
                </div>
              ) : (
                /* Connected View */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  {/* Scheduling Form */}
                  <div className="space-y-4 bg-slate-50/60 p-4 rounded-2xl border border-slate-200/50">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
                        <span className="material-symbols-outlined text-emerald-600 text-sm">schedule_send</span>
                        <span>Agendar Nuevo Turno</span>
                      </span>
                    </div>

                    {calSuccess && (
                      <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl text-xs flex gap-1.5 animate-fade-in">
                        <span className="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
                        <span className="font-medium">{calSuccess}</span>
                      </div>
                    )}

                    {calError && (
                      <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex gap-1.5">
                        <span className="material-symbols-outlined text-red-600 text-base">error</span>
                        <span className="font-medium">{calError}</span>
                      </div>
                    )}

                    <form onSubmit={handleScheduleEvent} className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600">Nombre del Paciente / Cliente</label>
                        <input
                          type="text"
                          required
                          value={calPatientName}
                          onChange={(e) => setCalPatientName(e.target.value)}
                          placeholder="Ej: Odontóloga Sofía / Paciente: Carlos"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600">Detalle / Servicio solicitado</label>
                        <input
                          type="text"
                          required
                          value={calDescription}
                          onChange={(e) => setCalDescription(e.target.value)}
                          placeholder="Ej: Consulta de ortodoncia general"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">Fecha</label>
                          <input
                            type="date"
                            required
                            value={calDate}
                            onChange={(e) => setCalDate(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-slate-600">Hora</label>
                          <input
                            type="time"
                            required
                            value={calTime}
                            onChange={(e) => setCalTime(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-slate-600">Duración Estimada</label>
                        <select
                          value={calDuration}
                          onChange={(e) => setCalDuration(Number(e.target.value))}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                        >
                          <option value={15}>15 Minutos</option>
                          <option value={30}>30 Minutos</option>
                          <option value={45}>45 Minutos</option>
                          <option value={60}>1 Hora</option>
                          <option value={120}>2 Horas</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={calLoading}
                        className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {calLoading ? (
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        ) : (
                          <span className="material-symbols-outlined text-sm font-bold">event_available</span>
                        )}
                        <span>Registrar en Google Calendar</span>
                      </button>
                    </form>
                  </div>

                  {/* Scheduled turnos viewer */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1">
                        <span className="material-symbols-outlined text-blue-700 text-sm">calendar_month</span>
                        <span>Próximos Turnos (Google Calendar)</span>
                      </span>
                      <button
                        onClick={loadCalendarEvents}
                        title="Sincronizar"
                        className="p-1 hover:bg-slate-100 rounded-full text-slate-500 hover:text-slate-700 transition-colors cursor-pointer flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-sm">refresh</span>
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1 no-scrollbar">
                      {calEvents.length === 0 ? (
                        <div className="p-8 text-center bg-slate-50/50 rounded-2xl border border-slate-100 border-dashed flex flex-col items-center gap-1.5 text-slate-400">
                          <span className="material-symbols-outlined text-xl">event_busy</span>
                          <span className="text-[11px] font-medium">No hay turnos próximos agendados.</span>
                        </div>
                      ) : (
                        calEvents.map((evt) => {
                          const start = evt.start?.dateTime || evt.start?.date || '';
                          const dateObj = new Date(start);
                          const dateFormatted = isNaN(dateObj.getTime()) 
                            ? 'Fecha no definida' 
                            : dateObj.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

                          return (
                            <div 
                              key={evt.id} 
                              className="p-3 bg-white border border-slate-100 rounded-xl shadow-sm flex items-start gap-2.5 hover:border-slate-200 transition-colors"
                            >
                              <span className="material-symbols-outlined text-blue-700 bg-blue-50/70 p-1.5 rounded-lg text-sm shrink-0 font-bold">event</span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-800 truncate leading-tight">{evt.summary}</p>
                                <p className="text-[10px] text-slate-500 truncate mt-0.5">{evt.description || 'Sin detalles'}</p>
                                <p className="text-[10px] text-blue-700 font-bold mt-1.5 flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[11px]">schedule</span>
                                  <span>{dateFormatted} hs</span>
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Disconnect Footer */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                        <span className="material-symbols-outlined text-[11px] text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>fiber_manual_record</span>
                        <span>Cuenta Vinculada</span>
                      </span>
                      <button
                        onClick={handleDisconnectCalendar}
                        className="text-[10px] text-red-600 hover:text-red-700 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[12px]">logout</span>
                        <span>Desconectar Agenda</span>
                      </button>
                    </div>
                  </div>

                </div>
              )}
            </div>
          )}
        </section>

        {/* Google Maps Integration Section */}
        <section id="google-maps-section" className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_4px_15px_rgba(0,0,0,0.02)] space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-display font-bold text-base text-slate-800 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-red-600 text-xl font-bold">location_on</span>
                <span>Integración con Google Maps</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Haz que tus vecinos te encuentren en el mapa físico. Vincula tu ubicación oficial o crea tu ficha en Google.
              </p>
            </div>
            {merchant.plan === 'Premium' ? (
              <span className="text-[10px] font-bold bg-red-50 text-red-700 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Premium Activo
              </span>
            ) : (
              <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Básico (Limitado)
              </span>
            )}
          </div>

          {merchant.plan !== 'Premium' ? (
            /* Teaser upgrade section for non-premium merchants */
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="font-display font-bold text-sm text-slate-700 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-amber-500 text-lg">workspace_premium</span>
                  <span>¡Integra tu negocio con Google Maps en Plan Premium!</span>
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed max-w-md">
                  Los comercios y profesionales Premium pueden integrar su perfil de Google Maps, mostrando un mapa interactivo directo en su catálogo y permitiendo calcular rutas en tiempo real.
                </p>
              </div>
              <button 
                onClick={() => {
                  alert('Para mejorar tu plan, contacta al administrador o realiza el upgrade simulado en Mercado Pago.');
                }}
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all self-start md:self-center cursor-pointer"
              >
                Saber más
              </button>
            </div>
          ) : (
            /* Real Google Maps Integration for Premium Plan */
            <div className="space-y-5">
              {!isMapsConnected ? (
                /* Unconnected View */
                <div className="space-y-4">
                  {!showMapsForm && !showMapsWizard ? (
                    <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-6 flex flex-col items-center text-center space-y-4">
                      <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                        <span className="material-symbols-outlined text-red-600 text-2xl font-bold">map</span>
                      </div>
                      <div className="space-y-1">
                        <p className="font-display font-bold text-sm text-slate-800">Conecta tu Ficha en Google Maps</p>
                        <p className="text-xs text-slate-500 max-w-md">
                          ¿Tu negocio ya se encuentra registrado en Google Maps? Vincúlalo para mostrar tu mapa o crea uno gratis si aún no lo tienes.
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md justify-center pt-2">
                        <button
                          onClick={() => {
                            setShowMapsForm(true);
                            setShowMapsWizard(false);
                          }}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                        >
                          <span className="material-symbols-outlined text-sm">link</span>
                          <span>Vincular Ficha de Maps</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowMapsWizard(true);
                            setShowMapsForm(false);
                          }}
                          className="flex-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                        >
                          <span className="material-symbols-outlined text-sm">add_location</span>
                          <span>Crear Ficha en Google Maps</span>
                        </button>
                      </div>
                    </div>
                  ) : showMapsForm ? (
                    /* Vincular Form */
                    <div
                      className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
                        <p className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-red-600 text-lg">link</span>
                          <span>Vincular Ubicación Existente</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowMapsForm(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <span className="material-symbols-outlined text-lg">close</span>
                        </button>
                      </div>

                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Dirección del Local</label>
                          <input
                            type="text"
                            placeholder="Ej. Av. San Martín 1234, Frías"
                            value={mapsAddress}
                            onChange={(e) => setMapsAddress(e.target.value)}
                            className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-red-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">Enlace para Compartir de Google Maps</label>
                          <div className="relative">
                            <input
                              type="url"
                              placeholder="Ej. https://maps.app.goo.gl/..."
                              value={mapsPlaceLink}
                              onChange={(e) => setMapsPlaceLink(e.target.value)}
                              className="w-full text-xs pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-200 focus:outline-none focus:border-red-500"
                              required
                            />
                            <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-slate-400 text-lg">language</span>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                            Abre Google Maps, busca tu negocio, haz clic en <strong>Compartir</strong> y copia el enlace.
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-end pt-2 border-t border-slate-200/40">
                        <button
                          type="button"
                          onClick={() => setShowMapsForm(false)}
                          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!mapsPlaceLink.trim()) {
                              alert('Por favor, ingresa el enlace de tu negocio en Google Maps.');
                              return;
                            }
                            await updateMerchantProfile(merchant.id, merchant.rubro, merchant.avatar, mapsAddress, mapsPlaceLink);
                            onLogMessage(`GOOGLE MAPS: Ubicación vinculada exitosamente para: ${merchant.name}`, 'success');
                            setShowMapsForm(false);
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                        >
                          Confirmar Vinculación
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Step-by-Step Creation Wizard */
                    <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-200/50 pb-3">
                        <p className="font-display font-bold text-sm text-slate-800 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-red-600 text-lg">add_location_alt</span>
                          <span>Asistente: Crear tu Ficha en Google Maps</span>
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowMapsWizard(false)}
                          className="text-slate-400 hover:text-slate-600"
                        >
                          <span className="material-symbols-outlined text-lg">close</span>
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        Tener tu negocio en Google Maps es <strong>100% gratis</strong> y te permitirá recibir visitas físicas de vecinos. Sigue estos sencillos pasos:
                      </p>

                      <div className="space-y-4 pt-1">
                        {/* Step 1 */}
                        <div className="flex gap-3">
                          <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">1</div>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-800">Abre Google Business Profile</p>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              Haz clic en el siguiente enlace oficial para comenzar tu registro en Google. Es rápido y guiado.
                            </p>
                            <a
                              href="https://www.google.com/business/"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold px-3 py-1.5 rounded-lg border border-red-100 transition-all mt-1 cursor-pointer"
                            >
                              <span>Ir a Google Business Profile</span>
                              <span className="material-symbols-outlined text-xs">open_in_new</span>
                            </a>
                          </div>
                        </div>

                        {/* Step 2 */}
                        <div className="flex gap-3">
                          <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">2</div>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-800">Escribe el nombre de tu comercio</p>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              Te recomendamos usar el nombre <strong>"{merchant.name}"</strong> y el rubro <strong>"{merchant.rubro}"</strong> para mantener la consistencia con tu perfil de MicroHub.
                            </p>
                          </div>
                        </div>

                        {/* Step 3 */}
                        <div className="flex gap-3">
                          <div className="w-6 h-6 rounded-full bg-red-100 text-red-700 font-bold text-xs flex items-center justify-center shrink-0">3</div>
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-slate-800">Copia el enlace de tu ficha nueva</p>
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              Una vez creada o en proceso de verificación, Google te dará una dirección compartible. Regresa aquí para pegarla y completar la integración.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-end pt-3 border-t border-slate-200/50">
                        <button
                          type="button"
                          onClick={() => {
                            setShowMapsWizard(false);
                            setShowMapsForm(true);
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow-sm cursor-pointer"
                        >
                          ¡Ya lo hice, vincular ahora!
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Connected Map View */
                <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-red-600 text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>beenhere</span>
                      <div>
                        <p className="text-xs font-bold text-slate-800">Ubicación Sincronizada</p>
                        <p className="text-[10px] text-slate-500 font-medium">{mapsAddress}</p>
                      </div>
                    </div>
                    <a
                      href={mapsPlaceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-700 hover:underline font-semibold flex items-center gap-0.5"
                    >
                      <span>Ver en Google Maps</span>
                      <span className="material-symbols-outlined text-xs">open_in_new</span>
                    </a>
                  </div>

                  {/* Gorgeous simulated Google Map iframe / visual representation with pin */}
                  <div className="relative w-full h-44 rounded-xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100 flex items-center justify-center group">
                    {/* Simulated Map Background Grid pattern */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:20px_20px] opacity-60" />
                    
                    {/* Simulated Map Roads/Routes */}
                    <div className="absolute top-1/2 left-0 w-full h-4 bg-slate-200 -translate-y-1/2 rotate-12" />
                    <div className="absolute top-0 left-1/3 w-6 h-full bg-slate-200 -rotate-45" />
                    <div className="absolute top-0 left-2/3 w-8 h-full bg-slate-200 rotate-45" />

                    {/* Central Red Pin animation */}
                    <div className="relative z-10 flex flex-col items-center">
                      <div className="w-10 h-10 bg-red-600/10 rounded-full absolute -top-1 animate-ping" />
                      <span className="material-symbols-outlined text-red-600 text-4xl font-bold filter drop-shadow-md select-none pointer-events-none animate-bounce">location_on</span>
                      
                      {/* Interactive Tooltip Card on the simulated map */}
                      <div className="bg-white rounded-lg p-2 shadow-md border border-slate-100 text-center space-y-0.5 mt-2 max-w-[180px] pointer-events-none select-none">
                        <p className="text-[10px] font-bold text-slate-800 truncate">{merchant.name}</p>
                        <div className="flex items-center justify-center gap-0.5">
                          <span className="material-symbols-outlined text-amber-400 text-[10px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          <span className="text-[9px] font-bold text-slate-600">4.9 (48 reseñas)</span>
                        </div>
                      </div>
                    </div>

                    <div className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-sm rounded px-1.5 py-0.5 text-[8px] font-bold text-slate-500 shadow-sm border border-slate-100">
                      GOOGLE MAPS SIMULATOR
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/50">
                    <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                      <span className="material-symbols-outlined text-[11px] text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>fiber_manual_record</span>
                      <span>Integración Activa en MicroHub</span>
                    </span>
                    <button
                      onClick={async () => {
                        if (confirm('¿Estás seguro de que deseas desconectar tu negocio de Google Maps?')) {
                          await updateMerchantProfile(merchant.id, merchant.rubro, merchant.avatar, merchant.location, '');
                          onLogMessage('GOOGLE MAPS: Ubicación desvinculada del perfil.', 'info');
                        }
                      }}
                      className="text-[10px] text-red-600 hover:text-red-700 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[12px]">delete</span>
                      <span>Desconectar Maps</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {/* 2. LOCKED MODAL OVERLAY: Blocked Screen (bloqueado) */}
      <AnimatePresence>
        {merchant.status === 'bloqueado' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Dark glass overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />

            {/* Locked Box Container */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              className="bg-white w-full max-w-md rounded-[24px] shadow-2xl p-8 flex flex-col items-center text-center border border-slate-100 relative z-10"
            >
              {/* Animated Lock Icon */}
              <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-5 animate-bounce-subtle">
                <span className="material-symbols-outlined text-[42px]" style={{ fontVariationSettings: "'FILL' 1" }}>lock_person</span>
              </div>

              <h2 className="font-display font-extrabold text-2xl text-slate-800 mb-2">Cuenta Suspendida</h2>
              <p className="text-slate-500 text-sm leading-relaxed mb-8 max-w-[320px]">
                Tu plan ha sido suspendido por falta de pago. Para continuar utilizando los servicios profesionales de <b>MicroHub</b> y volver a ser visible para tus vecinos, por favor regulariza tu situación.
              </p>

              {/* Action Buttons */}
              <div className="w-full space-y-3.5">
                {isPaying ? (
                  <button
                    disabled
                    className="flex items-center justify-center gap-3 w-full h-14 bg-blue-900 text-white rounded-full font-semibold text-sm shadow-lg opacity-85"
                  >
                    <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Procesando Mercado Pago...</span>
                  </button>
                ) : paymentSuccess ? (
                  <button
                    disabled
                    className="flex items-center justify-center gap-2 w-full h-14 bg-emerald-700 text-white rounded-full font-semibold text-sm shadow-lg"
                  >
                    <span className="material-symbols-outlined text-xl">check_circle</span>
                    <span>¡Pago Exitoso! Reactivando...</span>
                  </button>
                ) : (
                  <button
                    onClick={handleMercadoPagoPayment}
                    className="flex items-center justify-center gap-3.5 w-full h-14 bg-blue-900 hover:bg-blue-950 text-white rounded-full font-display font-bold text-sm shadow-lg transition-all active:scale-[0.98] duration-200"
                  >
                    {/* Simplified Mercado Pago icon */}
                    <span className="material-symbols-outlined text-lg">credit_card</span>
                    <span>Pagar Suscripción vía Mercado Pago</span>
                  </button>
                )}

                <button
                  onClick={() => alert('Soporte Técnico de MicroHub notificado. Nos comunicaremos a la brevedad.')}
                  className="w-full py-3 text-slate-500 font-semibold hover:text-blue-900 transition-colors text-xs flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-base">support_agent</span>
                  <span>Contactar Soporte Técnico</span>
                </button>
              </div>

              {/* Secure Footnote */}
              <div className="mt-6 pt-5 border-t border-slate-100 w-full flex items-center justify-center gap-1.5 text-slate-400">
                <span className="material-symbols-outlined text-sm">verified_user</span>
                <span className="text-[10px] font-bold tracking-wider uppercase">Transacción Segura en MicroHub</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Upload Offer Form */}
      <AnimatePresence>
        {showAddOfferModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddOfferModal(false)}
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
                  <span className="material-symbols-outlined text-blue-700 bg-blue-50 p-1.5 rounded-lg">photo_camera</span>
                  <h3 className="font-display font-bold text-lg text-slate-800">Publicar una Oferta</h3>
                </div>
                <button
                  onClick={() => setShowAddOfferModal(false)}
                  className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleCreateOffer} className="space-y-4">
                {offerModerationError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex gap-2"
                  >
                    <span className="material-symbols-outlined text-red-600 text-base shrink-0">gavel</span>
                    <span className="font-medium leading-normal">{offerModerationError}</span>
                  </motion.div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">Título de la Oferta / Producto / Servicio</label>
                  <input
                    type="text"
                    required
                    value={newOfferTitle}
                    onChange={(e) => setNewOfferTitle(e.target.value)}
                    placeholder="Ej: Media docena de Facturas Caseras"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 block">Precio (Ej: $4.500 o Consultar)</label>
                    <input
                      type="text"
                      required
                      value={newOfferPrice}
                      onChange={(e) => setNewOfferPrice(e.target.value)}
                      placeholder="Ej: $4.500"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-600 block">Rubro / Categoría</label>
                    <select
                      required
                      value={newOfferCategory}
                      onChange={(e) => setNewOfferCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all cursor-pointer"
                    >
                      <option value="">Seleccione...</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.name}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">URL de Imagen (Opcional, tiene por defecto)</label>
                  <input
                    type="url"
                    value={newOfferImage}
                    onChange={(e) => setNewOfferImage(e.target.value)}
                    placeholder="https://ejemplo.com/croissant.jpg"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">publish</span>
                  <span>Publicar Oferta</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Configurar Perfil y Rubro (Category Dynamic support) with "Otro" handler */}
      <AnimatePresence>
        {showEditRubroModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditRubroModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 border border-slate-100 relative z-10 max-h-[90vh] overflow-y-auto no-scrollbar"
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-700 bg-blue-50 p-1.5 rounded-lg">manage_accounts</span>
                  <h3 className="font-display font-bold text-lg text-slate-800">Configuración del Perfil</h3>
                </div>
                <button
                  onClick={() => setShowEditRubroModal(false)}
                  className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleUpdateRubro} className="space-y-5">
                <p className="text-slate-500 text-xs leading-relaxed">
                  Actualiza la información visible de tu comercio. Los cambios se sincronizarán al instante en la cartelera de MicroHub.
                </p>

                {profileModerationError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex gap-2"
                  >
                    <span className="material-symbols-outlined text-red-600 text-base shrink-0">gavel</span>
                    <span className="font-medium leading-normal">{profileModerationError}</span>
                  </motion.div>
                )}

                {/* 1. Profile Image / Avatar Picker */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-600 block">Imagen de Perfil</label>
                  
                  {/* Current selected preview */}
                  <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200/60">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm shrink-0">
                      <img src={editedAvatar || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=150&h=150&q=80'} alt="Vista previa" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-slate-700">Foto del Comercio</p>
                      <input 
                        type="url"
                        value={editedAvatar}
                        onChange={(e) => setEditedAvatar(e.target.value)}
                        placeholder="O pega una URL de imagen personalizada"
                        className="w-full bg-transparent border-none p-0 focus:ring-0 text-xs text-slate-500 outline-none truncate"
                      />
                    </div>
                  </div>

                  {/* Preset Quick Chooser */}
                  <p className="text-[10px] text-slate-400 font-medium pt-1">O selecciona una imagen según tu sector:</p>
                  <div className="grid grid-cols-3 gap-2 p-1 border border-slate-100 rounded-lg">
                    {[
                      { name: 'Gastronomía', icon: 'restaurant', url: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Tecnología', icon: 'laptop_mac', url: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Salud/Dental', icon: 'health_and_safety', url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Servicios', icon: 'build', url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Moda/Diseño', icon: 'apparel', url: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Deportes', icon: 'fitness_center', url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Estética', icon: 'content_cut', url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Educación', icon: 'school', url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=150&h=150&q=80' },
                      { name: 'Negocio Gral', icon: 'storefront', url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=150&h=150&q=80' }
                    ].map((preset) => {
                      const isSelected = editedAvatar === preset.url;
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => setEditedAvatar(preset.url)}
                          className={`flex items-center gap-1.5 p-1.5 rounded-xl border text-left transition-all ${
                            isSelected 
                              ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500/10' 
                              : 'border-slate-100 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <span className={`material-symbols-outlined text-base ${isSelected ? 'text-blue-700' : 'text-slate-400'}`}>
                            {preset.icon}
                          </span>
                          <span className="text-[9px] font-bold text-slate-600 truncate">
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Category Rubro Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600 block">Rubro Principal</label>
                  <select
                    value={selectedRubro}
                    onChange={(e) => setSelectedRubro(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all cursor-pointer"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                    <option value="Otro">Otro (Especificar...)</option>
                  </select>
                </div>

                {/* DYNAMIC FIELD: Render if "Otro" is selected */}
                {selectedRubro === 'Otro' && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-1.5"
                  >
                    <label className="text-xs font-semibold text-slate-600 block">Escribe tu rubro personalizado</label>
                    <input
                      type="text"
                      required
                      value={customRubroText}
                      onChange={(e) => setCustomRubroText(e.target.value)}
                      placeholder="Ej: Soluciones Informáticas"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-700 outline-none text-sm transition-all"
                    />
                    <p className="text-[10px] text-blue-600 font-medium">Al guardar, este nuevo rubro se inyectará en el listado global de MicroHub.</p>
                  </motion.div>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white rounded-xl text-sm font-semibold transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  <span>Confirmar Cambios del Perfil</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
