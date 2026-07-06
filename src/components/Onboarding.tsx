/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';

import { Category, Ofertante, UserRole } from '../types';
import { useSupabase } from '../context/SupabaseContext';
import { supabase } from '../lib/supabase';

interface OnboardingProps {
  categories: Category[];
  ofertantes: Ofertante[];
  onAddCategory: (newCategoryName: string) => void;
  onSelectRole: (role: 'demandante' | 'ofertante' | 'admin', adminEmail?: string) => void;
  onRegisterMerchant: (merchant: Ofertante) => void;
  onSetCurrentMerchantId: (id: string) => void;
  onLogMessage: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
  onLoginBuyer: (name: string, email: string) => void;
}

export default function Onboarding({
  onSelectRole,
  onLogMessage,
  onLoginBuyer,
}: OnboardingProps) {
  const { signUpUser, signInUser, addCategory, categories } = useSupabase();
  
  // Flujos de navegación del MVP
  const [flow, setFlow] = useState('selection');

  // Estados de control, carga y errores
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [emailInput, setEmailInput] = useState('');

  // Formulario de Login unificado (con contraseña real)
  const [loginTab, setLoginTab] = useState('comprador');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Formulario Registro Cliente (Demandante)
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPassword, setClientPassword] = useState('');

  // Formulario Registro Comercio (Ofertante)
  const [ownerName, setOwnerName] = useState('');
  const [vendorEmail, setVendorEmail] = useState('');
  const [vendorPassword, setVendorPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [selectedRubro, setSelectedRubro] = useState('');
  const [customRubroText, setCustomRubroText] = useState('');

  // Sincronizar el rubro inicial cuando cargan las categorías de la base de datos
  useEffect(() => {
    if (categories && categories.length > 0 && !selectedRubro) {
      setSelectedRubro(categories[0].name);
    }
  }, [categories]);

  // 1. Ejecución de Login Real en Supabase
  const handleLoginSubmit = async (e: any) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) return;

    setIsLoading(true);
    setErrorMessage('');

    const { data, error } = await signInUser(loginEmail.trim(), loginPassword);

    if (error) {
      setErrorMessage(error.message);
      onLogMessage(`ERROR AUTH: Fallo en el inicio de sesión: ${error.message}`, 'error');
      setIsLoading(false);
      return;
    }

    if (data?.user) {
      const { data: userData, error: roleError } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      if (roleError || !userData) {
        setErrorMessage('No se pudo determinar el rol de la cuenta. Intenta nuevamente.');
        onLogMessage(`ERROR AUTH: No se pudo obtener el rol del usuario ${loginEmail}: ${roleError?.message}`, 'error');
        setIsLoading(false);
        return;
      }

      const userRole = userData.role as UserRole;
      onLogMessage(`AUTENTICACIÓN: Sesión iniciada con éxito para ${loginEmail}`, 'success');

      if (userRole === 'demandante') {
        onLoginBuyer(data.user.user_metadata?.display_name || 'Usuario', loginEmail);
      }

      onSelectRole(userRole, loginEmail);
    }
    setIsLoading(false);
  };

  // 2. Ejecución de Registro de Cliente Real en Supabase
  const handleClientRegisterSubmit = async (e: any) => {
    e.preventDefault();
    if (!clientEmail.trim() || !clientPassword.trim() || !clientName.trim()) return;

    setIsLoading(true);
    setErrorMessage('');

    const { error } = await signUpUser(
      clientEmail.trim(),
      clientPassword,
      'demandante' as UserRole,
      { display_name: clientName.trim() }
    );

    if (error) {
      setErrorMessage(error.message);
      onLogMessage(`ERROR REGISTRO: No se pudo crear el cliente: ${error.message}`, 'error');
      setIsLoading(false);
      return;
    }

    onLogMessage(`AUTENTICACIÓN: Cliente "${clientName}" registrado con éxito en Supabase.`, 'success');
    onLoginBuyer(clientName, clientEmail);
    onSelectRole('demandante' as UserRole, clientEmail);
    setIsLoading(false);
  };

  // 3. Validación Inicial de Datos de Comercio
  const handleMerchantRegisterNext = (e: any) => {
    e.preventDefault();
    if (!ownerName.trim() || !businessName.trim() || !vendorEmail.trim() || !vendorPassword.trim()) {
      alert('Por favor complete todos los datos requeridos');
      return;
    }
    setFlow('ofertante_plans');
  };

  // 4. Inserción Real de Comercio y Categoría en la Base de Datos
  const handleMerchantCompleteRegistration = async (planType: string) => {
    setIsLoading(true);
    setErrorMessage('');
    let finalRubro = selectedRubro;

    if (selectedRubro === 'Otro') {
      const trimmedCustom = customRubroText.trim();
      if (trimmedCustom) {
        await addCategory(trimmedCustom);
        finalRubro = trimmedCustom;
      } else {
        finalRubro = 'Servicio General';
      }
    }

    const { error } = await signUpUser(
      vendorEmail.trim(),
      vendorPassword,
      'ofertante' as UserRole,
      {
        nombre_negocio: businessName.trim(),
        rubro: finalRubro,
        plan_tipo: planType === 'Premium' ? 'premium' : 'basico'
      }
    );

    if (error) {
      setErrorMessage(error.message);
      onLogMessage(`ERROR REGISTRO: No se pudo crear el comercio: ${error.message}`, 'error');
      setIsLoading(false);
      setFlow('ofertante_register');
      return;
    }

    onLogMessage(
      `REGISTRO: Comercio "${businessName}" afiliado con éxito al Plan [${planType.toUpperCase()}] en Supabase.`,
      'success'
    );
    onSelectRole('ofertante' as UserRole, vendorEmail);
    setIsLoading(false);
  };

  // Validación de Administrador
  const handleAdminSubmit = (e: any) => {
    e.preventDefault();
    const formattedEmail = emailInput.trim().toLowerCase();
    if (formattedEmail === 'microhubfrias@gmail.com') {
      onSelectRole('admin' as UserRole, formattedEmail);
    } else {
      setErrorMessage('Acceso denegado. Email de administrador no válido.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 relative overflow-hidden font-sans">
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none opacity-40">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-blue-200/40 blur-[120px] rounded-full"></div>
        <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-emerald-200/40 blur-[120px] rounded-full"></div>
      </div>

      <main className="flex-grow flex flex-col p-6 max-w-lg mx-auto w-full pt-12 pb-12 justify-center">
        
        {errorMessage && (
          <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. SELECCIÓN DE ROL INICIAL */}
        {flow === 'selection' && (
          <div className="space-y-6">
            <header className="mb-8 text-center">
              <div className="flex justify-center items-center gap-2.5 mb-3">
                <span className="material-symbols-outlined text-blue-700 text-4xl">hub</span>
                <h1 className="font-display font-extrabold text-3xl tracking-tight text-blue-900">MicroHub</h1>
              </div>
              <p className="text-slate-600 font-medium text-sm max-w-[340px] mx-auto leading-relaxed">
                Ecosistema local de confianza. Encuentra y ofrece servicios en Frías de forma segura y sin intermediarios.
              </p>
            </header>

            <div className="space-y-5">
              <button
                onClick={() => { setErrorMessage(''); setFlow('demandante_register'); }}
                className="group relative w-full bg-white hover:bg-slate-50 active:scale-[0.98] transition-all duration-300 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-slate-100 overflow-hidden min-h-[200px]"
              >
                <div className="z-10 bg-blue-50 p-4 rounded-full mb-4 text-blue-600">
                  <span className="material-symbols-outlined text-[36px] block">search</span>
                </div>
                <h2 className="font-display font-bold text-lg text-slate-800 mb-1.5 z-10">Quiero buscar productos o servicios</h2>
                <p className="text-xs text-slate-500 z-10 max-w-[280px]">
                  Explora ofertas verificadas de tus vecinos, publica lo que buscas en la pizarra y conecta sin comisiones.
                </p>
              </button>

              <button
                onClick={() => { setErrorMessage(''); setFlow('ofertante_register'); }}
                className="group relative w-full bg-blue-900 hover:bg-blue-950 active:scale-[0.98] transition-all duration-300 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-[0_8px_25px_rgba(0,61,155,0.15)] overflow-hidden min-h-[200px]"
              >
                <div className="z-10 bg-white/10 p-4 rounded-full mb-4 text-white">
                  <span className="material-symbols-outlined text-[36px] block">storefront</span>
                </div>
                <h2 className="font-display font-bold text-lg text-white mb-1.5 z-10">Quiero ofrecer mis productos o servicios</h2>
                <p className="text-xs text-blue-100 z-10 max-w-[280px]">
                  Crea tu perfil profesional, publica ofertas, administra clientes y obtén la máxima visibilidad en tu localidad.
                </p>
              </button>
            </div>

            <div className="bg-slate-100/80 border border-slate-200/50 rounded-2xl p-4 text-center mt-2 shadow-sm">
              <p className="text-xs text-slate-500 font-semibold mb-2">¿Ya tienes una cuenta o comercio registrado?</p>
              <button
                type="button"
                onClick={() => { setErrorMessage(''); setFlow('login'); }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">login</span>
                <span>Ya tengo cuenta • Iniciar Sesión</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. REGISTRO DE CONSUMIDOR (DEMANDANTE) */}
        {flow === 'demandante_register' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <button onClick={() => setFlow('selection')} className="p-1 hover:bg-slate-100 rounded-full text-slate-500">
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Registro de Cliente</h2>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Crea tu cuenta de acceso</p>
              </div>
            </div>

            <form onSubmit={handleClientRegisterSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Tu Nombre y Apellido</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">person</span>
                  <input
                    type="text" required value={clientName} onChange={(e: any) => setClientName(e.target.value)}
                    placeholder="Ej: Marcos Pérez"
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Tu Correo Electrónico</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">mail</span>
                  <input
                    type="email" required value={clientEmail} onChange={(e: any) => setClientEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Tu Contraseña</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">lock</span>
                  <input
                    type="password" required minLength={6} value={clientPassword} onChange={(e: any) => setClientPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <button
                type="submit" disabled={isLoading}
                className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{isLoading ? 'Registrando...' : 'Completar Registro'}</span>
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-100">
              <button type="button" onClick={() => { setErrorMessage(''); setFlow('login'); setLoginTab('comprador'); }} className="text-xs text-blue-700 font-bold hover:underline cursor-pointer">
                ¿Ya tienes cuenta? Iniciar Sesión
              </button>
            </div>
          </div>
        )}

        {/* 3. REGISTRO DE VENDEDOR / PRESTADOR (OFERTANTE) */}
        {flow === 'ofertante_register' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <button onClick={() => setFlow('selection')} className="p-1 hover:bg-slate-100 rounded-full text-slate-500">
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Registro de Comercio</h2>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Paso 1 de 2: Datos de afiliación</p>
              </div>
            </div>

            <form onSubmit={handleMerchantRegisterNext} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Nombre Propietario</label>
                  <input
                    type="text" required value={ownerName} onChange={(e: any) => setOwnerName(e.target.value)} placeholder="Tu nombre"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Tu Email</label>
                  <input
                    type="email" required value={vendorEmail} onChange={(e: any) => setVendorEmail(e.target.value)} placeholder="comercio@mail.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Contraseña de acceso</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">lock</span>
                  <input
                    type="password" required minLength={6} value={vendorPassword} onChange={(e: any) => setVendorPassword(e.target.value)} placeholder="Mínimo 6 caracteres"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Nombre del Negocio o Servicio</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">storefront</span>
                  <input
                    type="text" required value={businessName} onChange={(e: any) => setBusinessName(e.target.value)} placeholder="Ej: Panadería El Sol"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Rubro Principal</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">category</span>
                  <select
                    value={selectedRubro} onChange={(e: any) => setSelectedRubro(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all cursor-pointer"
                  >
                    {categories && categories.map((cat: any) => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                    <option value="Otro">Otro...</option>
                  </select>
                </div>
              </div>

              {selectedRubro === 'Otro' && (
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-slate-700 block bg-blue-50/50 p-2 rounded border border-blue-100 text-blue-900">
                    Escribe el tipo de negocio o servicio:
                  </label>
                  <input
                    type="text" required={selectedRubro === 'Otro'} value={customRubroText} onChange={(e: any) => setCustomRubroText(e.target.value)}
                    placeholder="Ej: Servicios de Herrería Artística"
                    className="w-full px-3.5 py-2.5 bg-white border border-blue-300 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
              >
                <span>Siguiente: Selección de Plan</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-100">
              <button type="button" onClick={() => { setErrorMessage(''); setFlow('login'); setLoginTab('vendedor'); }} className="text-xs text-blue-700 font-bold hover:underline cursor-pointer">
                ¿Ya registraste tu comercio? Iniciar Sesión
              </button>
            </div>
          </div>
        )}

        {/* 4. SELECCIÓN DE PLAN */}
        {flow === 'ofertante_plans' && (
          <div className="space-y-6">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-200">
              <button onClick={() => setFlow('ofertante_register')} className="p-1 hover:bg-slate-200 rounded-full text-slate-500">
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Selecciona tu Plan</h2>
                <p className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Finaliza la afiliación de {businessName}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
                <h3 className="font-bold text-slate-800 text-base">Plan Básico</h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">Ideal para comenzar a tener visibilidad local.</p>
                <div className="text-2xl font-black text-slate-900 mb-4">$0 <span className="text-xs font-normal text-slate-400">/ 7 días gratis</span></div>
                <button
                  onClick={() => handleMerchantCompleteRegistration('Básico')} disabled={isLoading}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-all disabled:opacity-50"
                >
                  {isLoading ? 'Procesando...' : 'Elegir Básico'}
                </button>
              </div>

              <div className="bg-gradient-to-br from-blue-900 to-blue-950 text-white rounded-2xl p-5 shadow-md relative overflow-hidden border-2 border-blue-500">
                <h3 className="font-bold text-base">Plan Premium</h3>
                <p className="text-xs text-blue-200 mt-1 mb-4">Posicionamiento prioritario y estadísticas completas.</p>
                <div className="text-2xl font-black mb-4">$3.500 <span className="text-xs font-normal text-blue-300">/ mes</span></div>
                <button
                  onClick={() => handleMerchantCompleteRegistration('Premium')} disabled={isLoading}
                  className="w-full py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-all shadow-sm disabled:opacity-50"
                >
                  {isLoading ? 'Procesando...' : 'Elegir Premium'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. INICIAR SESIÓN UNIFICADO */}
        {flow === 'login' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl space-y-5">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <button onClick={() => setFlow('selection')} className="p-1 hover:bg-slate-100 rounded-full text-slate-500">
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <div>
                <h2 className="font-display font-extrabold text-lg text-slate-800">Iniciar Sesión</h2>
                <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Ingresa a tu ecosistema</p>
              </div>
            </div>

            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button" onClick={() => setLoginTab('comprador')}
                className={`py-1.5 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${loginTab === 'comprador' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Soy Comprador
              </button>
              <button
                type="button" onClick={() => setLoginTab('vendedor')}
                className={`py-1.5 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${loginTab === 'vendedor' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Soy Comercio
              </button>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Correo Electrónico</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">mail</span>
                  <input
                    type="email" required value={loginEmail} onChange={(e: any) => setLoginEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Contraseña</label>
                <div className="relative">
                  <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-base">lock</span>
                  <input
                    type="password" required value={loginPassword} onChange={(e: any) => setLoginPassword(e.target.value)}
                    placeholder="Tu contraseña segura"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                  />
                </div>
              </div>

              <button
                type="submit" disabled={isLoading}
                className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <span>{isLoading ? 'Verificando...' : 'Entrar'}</span>
              </button>
            </form>

            <div className="text-center pt-2 border-t border-slate-100 flex flex-col gap-2">
              <button type="button" onClick={() => setFlow('selection')} className="text-xs text-slate-500 hover:text-slate-800">
                ¿No tienes cuenta? <span className="text-blue-700 font-bold hover:underline">Regístrate</span>
              </button>
              <button type="button" onClick={() => setFlow('admin_login')} className="text-[10px] text-slate-400 font-bold tracking-wider hover:text-blue-900 uppercase">
                Consola de Administración
              </button>
            </div>
          </div>
        )}

        {/* 6. CONSOLA ADMIN ACCESO RAPIDO */}
        {flow === 'admin_login' && (
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl space-y-4">
            <div className="flex items-center gap-3 pb-2 border-b border-slate-100">
              <button onClick={() => setFlow('login')} className="p-1 hover:bg-slate-100 rounded-full text-slate-500">
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <h2 className="font-display font-extrabold text-base text-slate-800">Acceso Administrador</h2>
            </div>

            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Email de Administrador</label>
                <input
                  type="email" required value={emailInput} onChange={(e: any) => setEmailInput(e.target.value)}
                  placeholder="microhubfrias@gmail.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs transition-all"
                />
              </div>
              <button type="submit" className="w-full py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-bold transition-all">
                Verificar Credenciales Administrativas
              </button>
            </form>
          </div>
        )}

      </main>
    </div>
  );
}