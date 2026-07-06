import React, { createContext, useContext, useState, useEffect } from 'react';

import { supabase } from '../lib/supabase';
import { Category, Ofertante, Demand, Offer, SystemLog, UserRole, SubscriptionStatus } from '../types';

interface SupabaseContextType {
  user: any;
  role: UserRole | 'onboarding';
  currentMerchantId: string | null;
  merchantProfile: Ofertante | null;
  categories: Category[];
  ofertantes: Ofertante[];
  offers: Offer[];
  demands: Demand[];
  logs: SystemLog[];
  loading: boolean;
  
  signUpUser: (email: string, password: string, role: UserRole, metadata: any) => Promise<{ data: any; error: any }>;
  signInUser: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signOutUser: () => Promise<void>;
  
  addCategory: (name: string) => Promise<void>;
  updateCategoryIcon: (id: string, icon: string) => Promise<void>;
  
  addDemand: (title: string, location: string, createdBy: string) => Promise<void>;
  editDemand: (id: string, title: string, location: string) => Promise<void>;
  deleteDemand: (id: string) => Promise<void>;
  
  addOffer: (title: string, category: string, price: string, imageUrl: string) => Promise<void>;
  toggleOfferPause: (offerId: string) => Promise<void>;
  
  updateMerchantStatus: (id: string, status: SubscriptionStatus) => Promise<void>;
  updateMerchantProfile: (id: string, rubro: string, avatar: string, location?: string, mapsLink?: string) => Promise<void>;
  simulateMercadoPagoPayment: (merchantId: string) => Promise<void>;
  
  searchOffers: (query: string) => Promise<Offer[]>;
  searchDemands: (query: string) => Promise<Demand[]>;
  logMessage: (message: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

export const useSupabase = () => {
  const context = useContext(SupabaseContext);
  if (!context) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return context;
};

// Declaración única, limpia y tipada explícitamente para evitar duplicaciones
export const SupabaseProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<UserRole | 'onboarding'>('onboarding');
  const [currentMerchantId, setCurrentMerchantId] = useState<string | null>(null);
  const [merchantProfile, setMerchantProfile] = useState<Ofertante | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [ofertantes, setOfertantes] = useState<Ofertante[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [demands, setDemands] = useState<Demand[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [loading, setLoading] = useState(true);

  const logMessage = (message: string, type: 'info' | 'success' | 'warning' | 'error') => {
    const now = new Date();
    const timeString = now.toTimeString().split(' ')[0];
    const newLog: SystemLog = {
      id: `log-${Date.now()}-${Math.random()}`,
      timestamp: timeString,
      message,
      type,
    };
    setLogs((prev: any[]) => [newLog, ...prev]);
  };

  const mapProfile = (row: any): Ofertante => {
    return {
      id: row.id,
      name: row.nombre_negocio || '',
      rubro: row.rubro || '',
      plan: row.plan_tipo === 'premium' ? 'Premium' : 'Básico',
      status: (row.plan_estado as SubscriptionStatus) || 'gracia',
      viewsToday: row.views_today ?? 0,
      newOrders: row.new_orders ?? 0,
      avatar: row.avatar || 'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=150&h=150&q=80',
      location: row.direccion || 'Frías, Santiago del Estero',
      mapsLink: row.google_maps_link || '',
      email: row.users?.email || '',
      registeredAt: row.created_at || new Date().toISOString(),
    };
  };

  const mapDemand = (row: any): Demand => {
    const diffTime = Math.abs(new Date().getTime() - new Date(row.created_at || 0).getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return {
      id: row.id,
      title: row.descripcion || '',
      location: row.location || '',
      createdBy: row.created_by || '',
      createdAt: row.created_at || new Date().toISOString(),
      daysAgoSimulated: diffDays,
    };
  };

  const mapOffer = (row: any): Offer => {
    return {
      id: row.id,
      oId: row.comercio_id || '',
      title: row.title || '',
      price: row.price || '',
      imageUrl: row.image_url || '',
      category: row.category || '',
      isPaused: !!row.is_paused,
    };
  };

  const fetchData = async () => {
    try {
      const { data: dbCategories, error: catErr } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (catErr) throw catErr;
      
      if (dbCategories) {
        setCategories(dbCategories.map((c: any) => ({
          id: c.id,
          name: c.name,
          icon: c.icon || 'storefront',
          colorBg: c.color_bg || 'bg-indigo-50',
          colorText: c.color_text || 'text-indigo-600'
        })));
      }

      const { data: dbProfiles, error: profErr } = await supabase
        .from('comercios_perfiles')
        .select('*, users(email)')
        .order('nombre_negocio');
      
      if (profErr) throw profErr;
      if (dbProfiles) {
        setOfertantes(dbProfiles.map(mapProfile));
      }

      const { data: dbOffers, error: offErr } = await supabase
        .from('offers')
        .select('*')
        .order('title');
      
      if (offErr) throw offErr;
      if (dbOffers) {
        setOffers(dbOffers.map(mapOffer));
      }

      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
      
      const { data: dbDemands, error: demErr } = await supabase
        .from('posts_demanda')
        .select('*')
        .gte('created_at', fiveDaysAgo.toISOString())
        .order('created_at', { ascending: false });
      
      if (demErr) throw demErr;
      if (dbDemands) {
        setDemands(dbDemands.map(mapDemand));
      }
    } catch (err: any) {
      console.error('Error fetching data from Supabase:', err);
      logMessage(`ERROR DB: No se pudieron cargar los datos de Supabase: ${err.message}`, 'error');
    }
  };

  useEffect(() => {
    fetchData().then(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event: string, session: any) => {
      setUser(session?.user ?? null);
      
      if (session?.user) {
        logMessage(`AUTH: Sesión detectada [${event}]. Cargando perfil de usuario...`, 'info');
        
        const { data: userData, error: userErr } = await supabase
          .from('users')
          .select('role')
          .eq('id', session.user.id)
          .single();
        
        if (userErr) {
          console.error('Error fetching user role:', userErr);
          setRole('onboarding');
          return;
        }

        const userRole = userData?.role as UserRole;
        setRole(userRole);
        
        if (userRole === 'ofertante') {
          const { data: profileData, error: profErr } = await supabase
            .from('comercios_perfiles')
            .select('*, users(email)')
            .eq('user_id', session.user.id)
            .single();
          
          if (profErr) {
            console.error('Error fetching merchant profile:', profErr);
          } else if (profileData) {
            const mapped = mapProfile(profileData);
            setMerchantProfile(mapped as any);
            setCurrentMerchantId(mapped.id);
          }
        } else {
          setMerchantProfile(null);
          setCurrentMerchantId(null);
        }
      } else {
        setRole('onboarding');
        setMerchantProfile(null);
        setCurrentMerchantId(null);
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const signUpUser = async (email: string, password: string, roleToRegister: UserRole, metadata: any) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          role: roleToRegister,
          ...metadata
        }
      }
    });
    
    if (error) {
      logMessage(`REGISTRO FALLIDO: ${error.message}`, 'error');
    } else {
      logMessage(`REGISTRO EXITOSO: Cuenta creada para ${email}`, 'success');
      fetchData();
    }
    return { data, error };
  };

  const signInUser = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) {
      logMessage(`INGRESO FALLIDO: ${error.message}`, 'error');
    } else {
      logMessage(`INGRESO EXITOSO: Sesión iniciada para ${email}`, 'success');
      fetchData();
    }
    return { data, error };
  };

  const signOutUser = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      logMessage(`ERROR CERRAR SESIÓN: ${error.message}`, 'error');
    } else {
      setUser(null);
      setRole('onboarding');
      setMerchantProfile(null);
      setCurrentMerchantId(null);
      logMessage('ACCESO: Sesión finalizada con éxito.', 'info');
    }
  };

  const addCategory = async (name: string) => {
    const id = `cat-${name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')}`;
    const newCat = {
      id,
      name,
      icon: 'storefront',
      color_bg: 'bg-indigo-50 hover:bg-indigo-100',
      color_text: 'text-indigo-600'
    };

    const { error } = await supabase.from('categories').insert(newCat);
    
    if (error) {
      logMessage(`ERROR CATEGORÍA: No se pudo agregar rubro "${name}": ${error.message}`, 'error');
    } else {
      logMessage(`CATEGORÍAS: Nuevo rubro "${name}" insertado en la BD y habilitado.`, 'success');
      fetchData();
    }
  };

  const updateCategoryIcon = async (id: string, icon: string) => {
    const { error } = await supabase.from('categories').update({ icon }).eq('id', id);
    if (error) {
      logMessage(`ERROR CATEGORÍA: No se pudo actualizar icono: ${error.message}`, 'error');
    } else {
      logMessage('CATEGORÍAS: Icono de categoría actualizado por el Administrator.', 'success');
      fetchData();
    }
  };

  const addDemand = async (title: string, location: string, createdBy: string) => {
    if (!user) return;
    const newDemand = {
      user_id: user.id,
      descripcion: title,
      categoria: 'General',
      location,
      created_by: createdBy,
    };

    const { error } = await supabase.from('posts_demanda').insert(newDemand);
    if (error) {
      logMessage(`ERROR DEMANDA: No se pudo crear la demanda: ${error.message}`, 'error');
    } else {
      logMessage(`PIZARRA: Demanda publicada con éxito en ${location}`, 'success');
      fetchData();
    }
  };

  const editDemand = async (id: string, title: string, location: string) => {
    const { error } = await supabase
      .from('posts_demanda')
      .update({ descripcion: title, location })
      .eq('id', id);

    if (error) {
      logMessage(`ERROR EDITAR DEMANDA: ${error.message}`, 'error');
    } else {
      logMessage('PIZARRA: Demanda editada exitosamente.', 'success');
      fetchData();
    }
  };

  const deleteDemand = async (id: string) => {
    const { error } = await supabase.from('posts_demanda').delete().eq('id', id);
    if (error) {
      logMessage(`ERROR BORRAR DEMANDA: ${error.message}`, 'error');
    } else {
      logMessage('PIZARRA: Demanda eliminada por el usuario.', 'warning');
      fetchData();
    }
  };

  const addOffer = async (title: string, category: string, price: string, imageUrl: string) => {
    if (!merchantProfile) return;
    const newOffer = {
      comercio_id: (merchantProfile as any).id,
      title,
      price,
      image_url: imageUrl,
      category,
      is_paused: false,
    };

    const { error } = await supabase.from('offers').insert(newOffer);
    if (error) {
      logMessage(`ERROR OFERTA: No se pudo agregar la oferta: ${error.message}`, 'error');
    } else {
      logMessage(`OFERTAS: Nueva promoción "${title}" creada por el comercio.`, 'success');
      fetchData();
    }
  };

  const toggleOfferPause = async (offerId: string) => {
    const offer = offers.find((o: Offer) => o.id === offerId);
    if (!offer) return;
    
    const { error } = await supabase
      .from('offers')
      .update({ is_paused: !offer.isPaused })
      .eq('id', offerId);

    if (error) {
      logMessage(`ERROR OFERTA: No se pudo pausar/activar la oferta: ${error.message}`, 'error');
    } else {
      logMessage(`OFERTAS: "${offer.title}" ha sido ${!offer.isPaused ? 'PAUSADA' : 'ACTIVADA'} en la BD.`, 'success');
      fetchData();
    }
  };

  const updateMerchantStatus = async (id: string, status: SubscriptionStatus) => {
    const { error } = await supabase
      .from('comercios_perfiles')
      .update({ plan_estado: status })
      .eq('id', id);

    if (error) {
      logMessage(`ERROR SUSCRIPCIÓN: No se pudo cambiar estado: ${error.message}`, 'error');
    } else {
      logMessage(`MERCADO PAGO / SUSCRIPCIONES: Comercio ID "${id}" cambió a: [${status.toUpperCase()}]`, 'success');
      fetchData();
    }
  };

  const updateMerchantProfile = async (id: string, rubro: string, avatar: string, location?: string, mapsLink?: string) => {
    const updates: any = { rubro, avatar };
    if (location !== undefined) updates.direccion = location;
    if (mapsLink !== undefined) updates.google_maps_link = mapsLink;

    const { error } = await supabase
      .from('comercios_perfiles')
      .update(updates)
      .eq('id', id);

    if (error) {
      logMessage(`ERROR PERFIL: No se pudo actualizar el perfil: ${error.message}`, 'error');
    } else {
      logMessage('COMERCIO: Perfil de comercio actualizado correctamente en la BD.', 'success');
      
      if (merchantProfile && (merchantProfile as any).id === id) {
        setMerchantProfile((prev: any) => prev ? { ...prev, rubro, avatar, location: location || prev.location } : null);
      }
      fetchData();
    }
  };

  const simulateMercadoPagoPayment = async (merchantId: string) => {
    logMessage(`MERCADO PAGO WEBHOOK (SIMULADO): Recibido evento de pago aprobado para comercio ID ${merchantId}.`, 'info');
    
    const { error } = await supabase
      .from('comercios_perfiles')
      .update({ plan_estado: 'activo' })
      .eq('id', merchantId);

    if (error) {
      logMessage(`MERCADO PAGO WEBHOOK ERROR: No se pudo aplicar el pago en BD: ${error.message}`, 'error');
    } else {
      logMessage(`MERCADO PAGO WEBHOOK ÉXITO: Plan de comercio ID ${merchantId} actualizado a [ACTIVO] en la BD.`, 'success');
      fetchData();
      
      if (merchantProfile && (merchantProfile as any).id === merchantId) {
        setMerchantProfile((prev: any) => prev ? { ...prev, status: 'activo' as SubscriptionStatus } : null);
      }
    }
  };

  const searchOffers = async (query: string): Promise<Offer[]> => {
    if (!query.trim()) {
      return offers;
    }
    
    try {
      const { data, error } = await supabase
        .from('offers')
        .select(`
          *,
          comercios_perfiles!inner(nombre_negocio, rubro, plan_estado)
        `)
        .eq('comercios_perfiles.plan_estado', 'activo')
        .or(`title.ilike.%${query}%,category.ilike.%${query}%,comercios_perfiles.nombre_negocio.ilike.%${query}%`);
      
      if (error) throw error;
      return (data || []).map(mapOffer);
    } catch (err) {
      console.error('Full-text search offers error:', err);
      return offers.filter((o: Offer) => 
        o.title.toLowerCase().includes(query.toLowerCase()) ||
        o.category.toLowerCase().includes(query.toLowerCase())
      );
    }
  };

  const searchDemands = async (query: string): Promise<Demand[]> => {
    if (!query.trim()) {
      return demands;
    }

    try {
      const { data, error } = await supabase
        .from('posts_demanda')
        .select('*')
        .textSearch('fts_vector', query, {
          config: 'spanish',
          type: 'websearch'
        });

      if (error) {
        const { data: fallbackData, error: fbError } = await supabase
          .from('posts_demanda')
          .select('*')
          .or(`descripcion.ilike.%${query}%,location.ilike.%${query}%,created_by.ilike.%${query}%`);
        
        if (fbError) throw fbError;
        return (fallbackData || []).map(mapDemand);
      }
      
      return (data || []).map(mapDemand);
    } catch (err) {
      console.error('Full-text search demands error:', err);
      return demands.filter((d: Demand) => 
        d.title.toLowerCase().includes(query.toLowerCase()) ||
        d.location.toLowerCase().includes(query.toLowerCase()) ||
        d.createdBy.toLowerCase().includes(query.toLowerCase())
      );
    }
  };

  return React.createElement(
    SupabaseContext.Provider,
    {
      value: {
        user,
        role,
        currentMerchantId,
        merchantProfile,
        categories,
        ofertantes,
        offers,
        demands,
        logs,
        loading,
        signUpUser,
        signInUser,
        signOutUser,
        addCategory,
        updateCategoryIcon,
        addDemand,
        editDemand,
        deleteDemand,
        addOffer,
        toggleOfferPause,
        updateMerchantStatus,
        updateMerchantProfile,
        simulateMercadoPagoPayment,
        searchOffers,
        searchDemands,
        logMessage,
      }
    },
    children
  );
};