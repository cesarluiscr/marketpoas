// Sistema basico de internacionalizacion (es / en).
// Para mantenerlo simple: diccionario plano por key + interpolacion simple.
// Uso:
//   const { t, locale, setLocale } = useI18n()
//   t('hero.title') -> 'Compra y Venta en Poás' (es) | 'Buy and Sell in Poás' (en)

import { useState, useEffect, useCallback } from 'react'

export type Locale = 'es' | 'en'

const STORAGE_KEY = 'marketpoas-locale'

const dict: Record<Locale, Record<string, string>> = {
  es: {
    'hero.title': 'Compra y Venta en Poás',
    'hero.subtitle': 'Marketplace del cantón de Poás',
    'nav.home': 'Inicio',
    'nav.map': 'Mapa',
    'nav.community': 'Comunidad',
    'nav.chat': 'Chat',
    'nav.mine': 'Míos',
    'nav.admin': 'Admin',
    'cta.publish': 'Publicar',
    'cta.login': 'Entrar',
    'cta.register': 'Registrarse',
    'search.placeholder': 'Buscar anuncios en MarketPoás...',
    'filter.all': 'Todas',
    'filter.sell': 'Vender',
    'filter.buy': 'Comprar',
    'listing.sell': 'Se vende',
    'listing.buy': 'Se compra',
    'listing.contact': 'Contactar al vendedor',
    'listing.chat': 'Chatear con el vendedor',
    'listing.offer': 'Hacer oferta',
    'listing.fav': 'Favorito',
    'listing.share': 'Compartir',
    'listing.report': 'Denunciar anuncio',
    'listing.block': 'Bloquear vendedor',
    'listing.viewSeller': 'Ver perfil del vendedor',
    'mine.title': 'Mi cuenta',
    'mine.editPass': 'Cambiar contraseña',
    'mine.subtab.listings': 'Mis anuncios',
    'mine.subtab.favorites': 'Favoritos',
    'mine.subtab.offers': 'Ofertas',
    'mine.subtab.searches': 'Búsquedas',
    'mine.subtab.stats': 'Estadísticas',
    'empty.noListings': 'Todavía no hay anuncios',
    'empty.publishFirst': 'Publica tu primer anuncio',
  },
  en: {
    'hero.title': 'Buy and Sell in Poás',
    'hero.subtitle': 'Marketplace of the Poás canton',
    'nav.home': 'Home',
    'nav.map': 'Map',
    'nav.community': 'Community',
    'nav.chat': 'Chat',
    'nav.mine': 'Mine',
    'nav.admin': 'Admin',
    'cta.publish': 'Post',
    'cta.login': 'Login',
    'cta.register': 'Sign up',
    'search.placeholder': 'Search listings in MarketPoás...',
    'filter.all': 'All',
    'filter.sell': 'Sell',
    'filter.buy': 'Buy',
    'listing.sell': 'For sale',
    'listing.buy': 'Wanted',
    'listing.contact': 'Contact seller',
    'listing.chat': 'Chat with seller',
    'listing.offer': 'Make offer',
    'listing.fav': 'Favorite',
    'listing.share': 'Share',
    'listing.report': 'Report listing',
    'listing.block': 'Block seller',
    'listing.viewSeller': 'View seller profile',
    'mine.title': 'My account',
    'mine.editPass': 'Change password',
    'mine.subtab.listings': 'My listings',
    'mine.subtab.favorites': 'Favorites',
    'mine.subtab.offers': 'Offers',
    'mine.subtab.searches': 'Saved searches',
    'mine.subtab.stats': 'Statistics',
    'empty.noListings': 'No listings yet',
    'empty.publishFirst': 'Post your first listing',
  },
}

export function useI18n() {
  const [locale, setLocaleState] = useState<Locale>('es')

  useEffect(() => {
    try {
      const saved = (typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY)) as Locale | null
      if (saved === 'es' || saved === 'en') setLocaleState(saved)
      else if (typeof navigator !== 'undefined' && navigator.language?.startsWith('en')) {
        setLocaleState('en')
      }
    } catch {}
  }, [])

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l)
    try { localStorage.setItem(STORAGE_KEY, l) } catch {}
  }, [])

  const t = useCallback((key: string, fallback?: string) => {
    return dict[locale][key] ?? dict.es[key] ?? fallback ?? key
  }, [locale])

  return { t, locale, setLocale }
}
