/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Category, Ofertante, Demand, Offer, SystemLog } from './types';

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'cat-gastronomia', name: 'Gastronomía', icon: 'restaurant', colorBg: 'bg-orange-50 hover:bg-orange-100', colorText: 'text-orange-600' },
  { id: 'cat-salud', name: 'Salud', icon: 'health_and_safety', colorBg: 'bg-red-50 hover:bg-red-100', colorText: 'text-red-600' },
  { id: 'cat-servicios', name: 'Servicios', icon: 'build', colorBg: 'bg-blue-50 hover:bg-blue-100', colorText: 'text-blue-600' },
  { id: 'cat-moda', name: 'Moda', icon: 'apparel', colorBg: 'bg-purple-50 hover:bg-purple-100', colorText: 'text-purple-600' },
  { id: 'cat-profesionales', name: 'Pro', icon: 'work', colorBg: 'bg-emerald-50 hover:bg-emerald-100', colorText: 'text-emerald-600' },
  { id: 'cat-deportes', name: 'Deportes', icon: 'fitness_center', colorBg: 'bg-yellow-50 hover:bg-yellow-100', colorText: 'text-yellow-600' }
];

export const INITIAL_OFFERTANTES: Ofertante[] = [
  {
    id: 'ofertante-panaderia',
    name: 'Panadería Central',
    rubro: 'Gastronomía',
    plan: 'Premium',
    status: 'activo',
    viewsToday: 1284,
    newOrders: 12,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDh8jIIslnCgKrhztrW8EeMysmLxIo_kAp_l0QHczHzW9pk4BxCiVjGCfdh4U4KVPwt7_YkFtCKcDljIqoBQkZpeiPN9xOSRdijQtlXf6HW7PyNNlnR-S4oNMa0w3Vy1jKYvZj5CGaw-0I3G8ZeJVtHuik3WFyzhOb68oK4LEDn5TO35Nv81x5ZQewiDJmehcU64vlTk8w1RsMIS6YywFmRTBAYCHAX0BkfxHr-bfh5Z2bfBqe7JGPhCsBeT-Pvy1mWf7DRKwzrqSk',
    location: 'A 0.4 km de ti • Centro',
    email: 'panaderia.central@gmail.com',
    registeredAt: '2026-06-25T10:00:00Z'
  },
  {
    id: 'ofertante-sushi',
    name: 'Sushi Gourmet Premium',
    rubro: 'Gastronomía',
    plan: 'Premium',
    status: 'activo',
    viewsToday: 652,
    newOrders: 8,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqaF85i1fqiAnhL6cD9tdpYPdke4MaezKytQUcsafXu8WC3sGpAmAWi4snF1Rm8t_HDLs_PpZjbitYV6fmOHQ9HjXd2Baf2fmye_ol2YIN7xQzyW6GivTHNy2Mh-VO593E2E8SZsWT-3K8Wq2JXArLbHV50A6HRrndHtlxm5lVNQrTFzDHw0b0MdroDIHANWn91v9u5dwE60pUKpGnNbESW7Wh8dLjMAu76ULQmUEsAmAEjhkZ2ZrITb_8WWKoLcGnWO8XtlRpvVs',
    location: 'A 1.2 km de ti • Centro',
    email: 'sushigourmet@gmail.com',
    registeredAt: '2026-06-20T14:30:00Z'
  },
  {
    id: 'ofertante-dental',
    name: 'Dental Norte',
    rubro: 'Salud',
    plan: 'Básico',
    status: 'gracia', // currently in 7-day grace period, showing orange alert
    viewsToday: 120,
    newOrders: 2,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDvQFv11wlFmswTgRS5aojJxTS_f4_eqyT5XzCRQgoixOpYRKl5AzAREbc-heG0xVAC28COc7_nY6D53NWJ5A9_-RmVYx0C-KfVSFpyoojrSMN2xQgWKbNUDW8x4os9hii5jmBJM5T0ibvhX1L2NlZq52qMjv4gLGzG9RKt9sCJHO7TSFxQV6udZq-CTg98edAfbVyCfOhrkn2B2YL-6cN0uWVzY9e0_O2h_Sxwx6mtHQzMVS43nt2-hCjFtZOtYJ0GTNhzC6m2f4c',
    location: 'A 2.5 km de ti • Barrio Norte',
    email: 'dentalnorte@gmail.com',
    registeredAt: '2026-06-18T08:00:00Z'
  },
  {
    id: 'ofertante-soporte',
    name: 'Soporte Técnico Laptop',
    rubro: 'Servicios',
    plan: 'Básico',
    status: 'bloqueado', // blocked, requiring payment
    viewsToday: 34,
    newOrders: 0,
    avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBgz-hkxnmQrY99vDMxBHFRr5fAOYVpWPmUn71WFSrmJu7XNgMUb_nOAgIX7x1nskw9ImZI-Y_m3PMEdc0RzINxT6GJ7FHb-_Q6GhT45RRZCYfdGUVxM6suAip7XqgRQwF9yIqPcveM_DyAa3xH7fNEFCuT_QteZNZVh0w9nk5wWTXtwHUYLwxBUagEWZmchnqINSdXupmgYxBqLU01OumICKnBs7qb__PisQa68qPoF0ounspe2ILeCS0f7IS1eWD_3yATKI0iOwA',
    location: 'A 0.5 km de ti • Palermo',
    email: 'soporte.laptops@gmail.com',
    registeredAt: '2026-06-15T09:15:00Z'
  }
];

export const INITIAL_OFFERS: Offer[] = [
  // Panadería Central Offers (ofertante-panaderia)
  {
    id: 'off-croissants',
    oId: 'ofertante-panaderia',
    title: 'Promo Croissants',
    price: '$4.500',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAH5krPkp3zEj4tBmAHPWLwg0STj7cPWMLXGgIJYbApUNkKAtn3_FyMsgJsmAmO2g5O-Qo_3_Ju9j5wVhW0wI_F-0mMHGuoFsm46QbJaA-Ho1qeUFgr6giWS5_IhwsoShgV8JSqY27v-ERj9Kpo3JrEvdna9SpaEjOaIto9GfxxyJK4omQ1P1xE8HnRe7l_aQgZyRJgSTelMu4jHp59Ee2Aw5b2xQFmB2socoTkWvZUTeFHGALHePdvQz20LJaAwBgUy8B286p_Ajk',
    category: 'Gastronomía',
    isPaused: false
  },
  {
    id: 'off-combo-desayuno',
    oId: 'ofertante-panaderia',
    title: 'Combo Desayuno',
    price: '$8.200',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCVN-xvmmSTuDq2QdBrPm4XjIiXVV0nh1O3KWVnI0F3sfVCmhvuRodS19w8XKkXfiXe3IeOe4yZ5ofQj70o4fdugMhabtPjuBW3ZFW0wTfLNC7YlJYTwSf8WYRoTmQiTIb1e5-2mWW_GUlC0fJDFoP68hE8EBqwRKFl1Son-A9Ja_gRRMRPSrAm-Q9b2D12rLtIPiQo7L6Zwgin9TTT7IarycRHuik50mMvULcxVG4MgusEFUYSV_ZzwdRhjkMGoiF7o5rltx13EJU',
    category: 'Gastronomía',
    isPaused: false
  },
  {
    id: 'off-torta-chocolate',
    oId: 'ofertante-panaderia',
    title: 'Torta Chocolate',
    price: '$12.000',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCGoos9V-3GYEGic1dgmbeGC-xiNsrC1Be13wAjUUMeSYE5vZ3dkyt8xsEPd7pZ05lHWpYEDsxugSKixELOzXD6j5Uxqm7OOxvmbJzj0iRaW60F1N6V4lS92x0gBg-c_t-8O0DNHXgau58K35B3Z4TOpjPIucRHarbVdrFD3oA8Jm00Tv7sIzBKkYm73lHHouSJnurtV18TC43ipheLBMfmeXuoBWfE-lOt5loPJHJmpr2ldyFbZzB6uyKEVpwBpJs8IW4-4RbqeAg',
    category: 'Gastronomía',
    isPaused: true
  },
  // Other offers
  {
    id: 'off-sushi',
    oId: 'ofertante-sushi',
    title: 'Sushi Gourmet Premium',
    price: '$12.500',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqaF85i1fqiAnhL6cD9tdpYPdke4MaezKytQUcsafXu8WC3sGpAmAWi4snF1Rm8t_HDLs_PpZjbitYV6fmOHQ9HjXd2Baf2fmye_ol2YIN7xQzyW6GivTHNy2Mh-VO593E2E8SZsWT-3K8Wq2JXArLbHV50A6HRrndHtlxm5lVNQrTFzDHw0b0MdroDIHANWn91v9u5dwE60pUKpGnNbESW7Wh8dLjMAu76ULQmUEsAmAEjhkZ2ZrITb_8WWKoLcGnWO8XtlRpvVs',
    category: 'Gastronomía',
    isPaused: false
  },
  {
    id: 'off-dental',
    oId: 'ofertante-dental',
    title: 'Consulta Dental General',
    price: 'Consultar',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDvQFv11wlFmswTgRS5aojJxTS_f4_eqyT5XzCRQgoixOpYRKl5AzAREbc-heG0xVAC28COc7_nY6D53NWJ5A9_-RmVYx0C-KfVSFpyoojrSMN2xQgWKbNUDW8x4os9hii5jmBJM5T0ibvhX1L2NlZq52qMjv4gLGzG9RKt9sCJHO7TSFxQV6udZq-CTg98edAfbVyCfOhrkn2B2YL-6cN0uWVzY9e0_O2h_Sxwx6mtHQzMVS43nt2-hCjFtZOtYJ0GTNhzC6m2f4c',
    category: 'Salud',
    isPaused: false
  },
  {
    id: 'off-soporte',
    oId: 'ofertante-soporte',
    title: 'Soporte Técnico Laptop',
    price: '$4.500/h',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBgz-hkxnmQrY99vDMxBHFRr5fAOYVpWPmUn71WFSrmJu7XNgMUb_nOAgIX7x1nskw9ImZI-Y_m3PMEdc0RzINxT6GJ7FHb-_Q6GhT45RRZCYfdGUVxM6suAip7XqgRQwF9yIqPcveM_DyAa3xH7fNEFCuT_QteZNZVh0w9nk5wWTXtwHUYLwxBUagEWZmchnqINSdXupmgYxBqLU01OumICKnBs7qb__PisQa68qPoF0ounspe2ILeCS0f7IS1eWD_3yATKI0iOwA',
    category: 'Servicios',
    isPaused: false
  },
  {
    id: 'off-lino',
    oId: 'ofertante-panaderia', // posted under a retail user but let's associate with general category
    title: 'Colección Otoño Lino',
    price: '$18.900',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAfiwoobiVT24kfZSd_bbnn8t9hq8nW6wjiVwY-VR86cuDlnQET_HfG-VUXAIOX53lfhxNqlIgC4IQ2rIlR83THpwdOiPoxTXo3go3Fbss5VuiXa3zCVd9r37nLeVvx0qzBEBYzkUi5lDvL34EvUO0gDewysfz8GZMerq-wCkn794vgyuPnX-SaCRiazacuk6025QORyCfWhDUtRHL3Gedl1OIKIQovnxZ9GNakL2GzW_fM9S6WQOHfimYwukDGKj1aZ7g7jEye2aA',
    category: 'Moda',
    isPaused: false
  }
];

export const INITIAL_DEMANDS: Demand[] = [
  {
    id: 'dem-tortas',
    title: 'Busco tortas temáticas para evento infantil este sábado',
    location: 'A 500m de ti',
    createdBy: 'Juan Delgado',
    createdAt: new Date().toISOString(), // Created just now
    daysAgoSimulated: 0
  },
  {
    id: 'dem-pan-domicilio',
    title: '¿Quién hace envíos de pan artesanal a domicilio?',
    location: 'Barrio Norte',
    createdBy: 'María Martínez',
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    daysAgoSimulated: 2
  },
  {
    id: 'dem-afilador-old',
    title: 'Busco afilador de cuchillos y herramientas para esta semana',
    location: 'Palermo',
    createdBy: 'Roberto Plaza',
    createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), // 6 days ago (EXPIRADO)
    daysAgoSimulated: 6
  }
];

export const INITIAL_LOGS: SystemLog[] = [
  { id: 'log-1', timestamp: '08:15:02', message: 'Sistema MicroHub inicializado correctamente.', type: 'info' },
  { id: 'log-2', timestamp: '08:16:30', message: 'Servicio de sincronización de Base de Datos operativo.', type: 'success' },
  { id: 'log-3', timestamp: '08:20:11', message: 'Email API detectó latencia de red (+1.5s).', type: 'warning' },
];
