/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';

// Data models & types
import { UserRole, SubscriptionStatus } from './types';
import { useSupabase } from './context/SupabaseContext';

// Components
import Onboarding from './components/Onboarding';
import DemandanteFeed from './components/DemandanteFeed';
import OfertanteDashboard from './components/OfertanteDashboard';
import AdminPanel from './components/AdminPanel';
import SimulatorConsole from './components/SimulatorConsole';

export default function App() {
  const {
    role: dbRole,
    categories,
    ofertantes,
    offers,
    demands,
    logs,
    logMessage,
    signOutUser,
    updateMerchantStatus,
    currentMerchantId: dbMerchantId,
  } = useSupabase();

  // Local role state — synced from Supabase session, but also settable
  // locally (e.g. for the simulator console or onboarding navigation)
  const [role, setRole] = useState<UserRole | 'onboarding'>('onboarding');

  useEffect(() => {
    setRole(dbRole);
  }, [dbRole]);

  // Simulation parameters (time-advance is for demo purposes only)
  const [currentSimulatedDays, setCurrentSimulatedDays] = useState(0);
  const [currentMerchantId, setCurrentMerchantId] = useState('ofertante-panaderia');

  useEffect(() => {
    if (dbMerchantId) {
      setCurrentMerchantId(dbMerchantId);
    }
  }, [dbMerchantId]);

  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  // Global Buyer details for registration preview
  const [buyerName, setBuyerName] = useState('Juan Delgado');
  const [buyerEmail, setBuyerEmail] = useState('juan.delgado@frias.com');

  // Track if a seller is currently browsing the public feed
  const [isMerchantBrowsing, setIsMerchantBrowsing] = useState(false);

  // Navigation reset counts
  const [demandanteResetCount, setDemandanteResetCount] = useState(0);
  const [ofertanteResetCount, setOfertanteResetCount] = useState(0);
  const [adminResetCount, setAdminResetCount] = useState(0);

  // Active sub-tabs (kept for navigation state tracking)
  const [activeDemandanteTab, setActiveDemandanteTab] = useState<'home' | 'pizarra' | 'buscar' | 'perfil'>('home');
  const [activeOfertanteTab, setActiveOfertanteTab] = useState<'inicio' | 'ofertas' | 'clientes' | 'perfil'>('inicio');
  const [activeAdminTab, setActiveAdminTab] = useState<'panel' | 'comercios' | 'logs'>('panel');

  // Simulator: advance simulated time (logs expiration events without touching Supabase)
  const advanceTime = (days: number) => {
    const nextDays = currentSimulatedDays + days;
    logMessage(`SISTEMA: Avanzando tiempo simulado por ${days} día(s). Día actual: ${nextDays}`, 'info');
    demands.forEach((dem) => {
      const ageBefore = currentSimulatedDays - dem.daysAgoSimulated;
      const ageAfter = nextDays - dem.daysAgoSimulated;
      if (ageBefore < 5 && ageAfter >= 5) {
        logMessage(
          `RECOLECTOR: Publicación de ${dem.createdBy} ("${dem.title.substring(0, 30)}...") ha caducado automáticamente tras 5 días.`,
          'warning'
        );
      }
    });
    setCurrentSimulatedDays(nextDays);
  };

  // Reset sandbox: sign out and return to onboarding
  const resetSimulation = async () => {
    await signOutUser();
    setCurrentSimulatedDays(0);
    setCurrentMerchantId('ofertante-panaderia');
    setAdminEmail(null);
    setRole('onboarding');
    setActiveDemandanteTab('home');
    setActiveOfertanteTab('inicio');
    setActiveAdminTab('panel');
    logMessage('SANDBOX: Sistema reiniciado. Sesión de Supabase finalizada.', 'info');
  };

  // Sandbox status change (simulator console)
  const handleSandboxStatusChange = (status: SubscriptionStatus) => {
    updateMerchantStatus(currentMerchantId, status);
  };

  // Onboarding role selection handler
  const handleSelectRoleFromOnboarding = (selectedRole: UserRole, email?: string) => {
    if (selectedRole === 'admin') {
      setAdminEmail(email || null);
    }
    setRole(selectedRole);
    logMessage(
      `ACCESO: Sesión iniciada con rol de [${selectedRole.toUpperCase()}]${email ? ` - Correo: ${email}` : ''}`,
      'info'
    );
  };

  // Render main view based on role
  const renderTabContent = () => {
    switch (role) {
      case 'demandante':
        return (
          <DemandanteFeed
            currentSimulatedDays={currentSimulatedDays}
            onGoHome={() => {
              if (isMerchantBrowsing) {
                setRole('ofertante');
                setIsMerchantBrowsing(false);
                logMessage('NAVEGACIÓN: Retornando al panel de control del comercio.', 'info');
              } else {
                setRole('onboarding');
              }
            }}
            resetKey={demandanteResetCount}
            onLogMessage={logMessage}
            onRegisterMerchant={() => {}}
            onSetCurrentMerchantId={setCurrentMerchantId}
            onRoleChange={setRole}
            initialBuyerName={buyerName}
            initialBuyerEmail={buyerEmail}
            isMerchantNavigation={isMerchantBrowsing}
            merchantNameSimulated={ofertantes.find((o) => o.id === currentMerchantId)?.name || 'Mi Comercio'}
            onReturnToDashboard={() => {
              setRole('ofertante');
              setIsMerchantBrowsing(false);
              logMessage('NAVEGACIÓN: Retornando al panel de control del comercio.', 'info');
            }}
          />
        );

      case 'ofertante':
        return (
          <OfertanteDashboard
            currentMerchantId={currentMerchantId}
            onLogMessage={logMessage}
            onGoHome={() => {
              setIsMerchantBrowsing(true);
              setRole('demandante');
              logMessage('NAVEGACIÓN: Abriendo cartelera de servicios en modo comprador.', 'info');
            }}
            resetKey={ofertanteResetCount}
          />
        );

      case 'admin':
        return (
          <AdminPanel
            ofertantes={ofertantes}
            logs={logs}
            categories={categories}
            adminEmail={adminEmail}
            onLogoutAdmin={() => {
              setRole('onboarding');
              setAdminEmail(null);
            }}
            onLogMessage={logMessage}
            onGoHome={() => setRole('onboarding')}
            resetKey={adminResetCount}
            onUpdateCategoryIcon={() => {}}
            onAddCategory={() => {}}
          />
        );

      default:
        return (
          <Onboarding
            categories={categories}
            ofertantes={ofertantes}
            onAddCategory={() => {}}
            onSelectRole={handleSelectRoleFromOnboarding}
            onRegisterMerchant={() => {}}
            onSetCurrentMerchantId={setCurrentMerchantId}
            onLogMessage={logMessage}
            onLoginBuyer={(name, email) => {
              setBuyerName(name);
              setBuyerEmail(email);
            }}
          />
        );
    }
  };

  return (
    <div className="min-h-screen relative font-sans text-slate-800 bg-slate-50 antialiased selection:bg-blue-100">

      {/* Simulation floating control helper */}
      <SimulatorConsole
        currentRole={role === 'onboarding' ? 'demandante' : role}
        currentMerchantId={currentMerchantId}
        ofertantes={ofertantes}
        currentSimulatedDays={currentSimulatedDays}
        onRoleChange={(newRole) => {
          if (newRole === 'admin') {
            setAdminEmail('microhubfrias@gmail.com');
          }
          setRole(newRole);
          logMessage(`SIMULADOR: Forzado de rol activo a [${newRole.toUpperCase()}]`, 'info');
        }}
        onMerchantChange={(id) => {
          setCurrentMerchantId(id);
          logMessage(`SIMULADOR: Comercio activo de simulación cambiado a [${ofertantes.find((o) => o.id === id)?.name}]`, 'info');
        }}
        onMerchantStatusChange={handleSandboxStatusChange}
        onAdvanceTime={advanceTime}
        onResetSimulation={resetSimulation}
      />

      {/* Main Container screen with transition */}
      <div className="w-full relative z-10">
        {renderTabContent()}
      </div>

      {/* Persistent App bottom navigators */}
      {role !== 'onboarding' && (
        <nav className="fixed bottom-0 left-0 w-full z-40 bg-white border-t border-slate-200/80 shadow-[0_-4px_15px_rgba(0,0,0,0.03)] flex justify-around items-center py-2.5 px-4 max-w-lg mx-auto left-1/2 -translate-x-1/2 rounded-t-2xl">
          <button
            onClick={() => {
              if (role === 'ofertante') {
                setIsMerchantBrowsing(true);
                setRole('demandante');
                logMessage('NAVEGACIÓN: Abriendo cartelera pública en modo comprador desde el menú inferior.', 'info');
              } else if (role === 'demandante') {
                setActiveDemandanteTab('home');
                setDemandanteResetCount((prev) => prev + 1);
                logMessage('NAVEGACIÓN: Reseteando cartelera pública.', 'info');
              } else {
                setRole('onboarding');
                logMessage('NAVEGACIÓN: Volviendo a la pantalla de selección.', 'info');
              }
            }}
            className="flex flex-col items-center justify-center text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
            title="Ir a la Cartelera Principal (Feed Público)"
          >
            <span className="material-symbols-outlined text-xl font-bold bg-blue-50 p-1.5 rounded-full">home</span>
            <span className="text-[10px] font-bold mt-0.5">Home Principal</span>
          </button>

          <button
            onClick={() => {
              if (role === 'demandante') {
                setActiveDemandanteTab('home');
                setDemandanteResetCount((prev) => prev + 1);
                logMessage('NAVEGACIÓN: Reseteando vista de Comprador.', 'info');
              }
              if (role === 'ofertante') {
                setActiveOfertanteTab('inicio');
                setOfertanteResetCount((prev) => prev + 1);
                logMessage('NAVEGACIÓN: Reseteando vista de Comercio.', 'info');
              }
              if (role === 'admin') {
                setActiveAdminTab('panel');
                setAdminResetCount((prev) => prev + 1);
                logMessage('NAVEGACIÓN: Reseteando panel de Administrador.', 'info');
              }
            }}
            className="flex flex-col items-center justify-center text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            title="Resetear pestaña actual"
          >
            <span className="material-symbols-outlined text-xl">grid_view</span>
            <span className="text-[10px] font-semibold mt-0.5">Mi Tablero</span>
          </button>

          <button
            onClick={() => {
              alert('Funcionalidad de chat simulada para contactar de manera directa y segura. No procesamos carritos ni comisiones.');
            }}
            className="flex flex-col items-center justify-center text-slate-400 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">chat_bubble</span>
            <span className="text-[10px] font-semibold mt-0.5">Mensajes</span>
          </button>

          <button
            onClick={async () => {
              await signOutUser();
              setRole('onboarding');
              setAdminEmail(null);
            }}
            className="flex flex-col items-center justify-center text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl bg-slate-100 p-1.5 rounded-full text-slate-700">logout</span>
            <span className="text-[10px] font-bold mt-0.5">Cerrar Sesión</span>
          </button>
        </nav>
      )}
    </div>
  );
}
