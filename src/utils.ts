/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Returns an intuitive default Unsplash image URL based on keywords within the selected rubro (niche/category).
 */
export function getAvatarForRubro(rubro: string): string {
  const norm = rubro.toLowerCase();
  
  if (
    norm.includes('informátic') ||
    norm.includes('tecnolog') ||
    norm.includes('comput') ||
    norm.includes('software') ||
    norm.includes('desarroll') ||
    norm.includes('program') ||
    norm.includes('sistemas') ||
    norm.includes('it') ||
    norm.includes('digital') ||
    norm.includes('celular') ||
    norm.includes('móvil')
  ) {
    // Tech / Computers / Software / Digital Solutions
    return 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('alimento') ||
    norm.includes('comida') ||
    norm.includes('gastronom') ||
    norm.includes('panader') ||
    norm.includes('reposter') ||
    norm.includes('pasteler') ||
    norm.includes('restauran') ||
    norm.includes('sushi') ||
    norm.includes('cafe') ||
    norm.includes('dulce') ||
    norm.includes('rotiser')
  ) {
    // Gastronomy / Food / Bakery
    return 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('salud') ||
    norm.includes('dent') ||
    norm.includes('medic') ||
    norm.includes('odontolog') ||
    norm.includes('psicolog') ||
    norm.includes('clinic') ||
    norm.includes('kinesiolog') ||
    norm.includes('farmacia')
  ) {
    // Health / Dental / Medical
    return 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('herrer') ||
    norm.includes('construc') ||
    norm.includes('manten') ||
    norm.includes('plomer') ||
    norm.includes('electri') ||
    norm.includes('servici') ||
    norm.includes('tecnic') ||
    norm.includes('arregl') ||
    norm.includes('pint') ||
    norm.includes('carpinter') ||
    norm.includes('talleres') ||
    norm.includes('artesano')
  ) {
    // Tools / Trades / Handyman / Services
    return 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('moda') ||
    norm.includes('indumentar') ||
    norm.includes('ropa') ||
    norm.includes('vestir') ||
    norm.includes('calzad') ||
    norm.includes('diseñ') ||
    norm.includes('boutique')
  ) {
    // Clothing / Apparel / Fashion
    return 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('deport') ||
    norm.includes('gimnas') ||
    norm.includes('gym') ||
    norm.includes('fútbol') ||
    norm.includes('entren') ||
    norm.includes('profe') ||
    norm.includes('futbol') ||
    norm.includes('atletismo')
  ) {
    // Sports / Fitness
    return 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('estetic') ||
    norm.includes('peluquer') ||
    norm.includes('barber') ||
    norm.includes('manicur') ||
    norm.includes('spa') ||
    norm.includes('bellez') ||
    norm.includes('cosmetolog')
  ) {
    // Beauty / Barber / Spa
    return 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=150&h=150&q=80';
  }
  if (
    norm.includes('educa') ||
    norm.includes('clase') ||
    norm.includes('enseñ') ||
    norm.includes('idiom') ||
    norm.includes('cursi') ||
    norm.includes('tutor') ||
    norm.includes('escuela')
  ) {
    // Education / Learning
    return 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=150&h=150&q=80';
  }

  // Generic beautiful storefront as safe professional default
  return 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=150&h=150&q=80';
}

/**
 * Scans a text for obscene, sexual, aggressive, or offensive keywords.
 * Returns an object indicating validity and the matched forbidden word if found.
 */
export function checkContentModeration(text: string): { isValid: boolean; matchedTerm?: string } {
  if (!text) return { isValid: true };
  
  const norm = text.toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, ""); // Remove accents for robust scanning

  const forbiddenWords = [
    // Sexual / Obscene
    'sexo', 'sexual', 'porno', 'pornografia', 'xxx', 'erotico', 'erotica', 'sensual', 
    'desnudo', 'desnuda', 'sexy', 'follar', 'chupar', 'paja', 'pingo', 'pija', 'concha', 
    'orto', 'coger', 'puta', 'puto', 'prostituta', 'orgia', 'tetas', 'pene', 'vagina', 'culo',
    
    // Bad language / Profanity
    'mierda', 'carajo', 'pelotudo', 'boludo', 'hijo de puta', 'forro', 'culiado', 'culiao', 
    'malparido', 'pendejo', 'estupido', 'tarado', 'idiota', 'maricon', 'cagador', 'garca', 
    'forra', 'mierd', 'pajero', 'infeliz',
    
    // Aggressive tendencies / Violence / Threats
    'matar', 'asesinar', 'golpear', 'violencia', 'guerra', 'armas', 'amenaza', 'te voy a', 
    'cagar a trompadas', 'robar', 'estafar', 'muerte', 'atacar', 'violador', 'violacion', 
    'odio', 'discriminacion', 'te vas a morir', 'basura', 'hijo de mil', 'mugriento'
  ];

  for (const word of forbiddenWords) {
    // Check if the word is found as a whole word or substring depending on context
    const regex = new RegExp(`\\b${word}\\b|${word}`, 'i');
    if (regex.test(norm)) {
      // Find the exact matched text for logs or friendly notice
      return { isValid: false, matchedTerm: word };
    }
  }

  return { isValid: true };
}

/**
 * Validates image URLs to ensure they don't contain suggestive keywords.
 */
export function checkImageModeration(url: string): { isValid: boolean; matchedTerm?: string } {
  if (!url) return { isValid: true };
  const norm = url.toLowerCase();
  
  const forbiddenKeywords = [
    'sexy', 'porn', 'erotic', 'naked', 'desnudo', 'desnuda', 'sexo', 'xxx', 'orgia', 'sensual'
  ];

  for (const keyword of forbiddenKeywords) {
    if (norm.includes(keyword)) {
      return { isValid: false, matchedTerm: keyword };
    }
  }

  return { isValid: true };
}

