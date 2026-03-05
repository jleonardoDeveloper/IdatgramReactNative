/**
 * Utilidades y funciones helper
 */

import { Dimensions, Platform } from 'react-native';

/**
 * Obtiene las dimensiones de la pantalla
 */
export const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

/**
 * Verifica si es iOS
 */
export const isIOS = Platform.OS === 'ios';

/**
 * Verifica si es Android
 */
export const isAndroid = Platform.OS === 'android';

/**
 * Formatea una fecha a formato legible
 */
export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (date.toDateString() === yesterday.toDateString()) {
    return 'Ayer';
  } else if (date.getFullYear() === today.getFullYear()) {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  return date.toLocaleDateString();
}

/**
 * Formatea números grandes (1000 -> 1K)
 */
export function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

/**
 * Valida un email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida una contraseña
 */
export function isValidPassword(password: string): boolean {
  return password.length >= 6;
}

/**
 * Valida un username
 */
export function isValidUsername(username: string): boolean {
  // Solo números, letras y guiones bajos
  const usernameRegex = /^[a-zA-Z0-9_]{3,30}$/;
  return usernameRegex.test(username);
}

/**
 * Genera un ID único
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Copia un texto al portapapeles
 */
export async function copyToClipboard(text: string): Promise<void> {
  // TODO: Implementar con expo-clipboard
}

/**
 * Comparte contenido
 */
export async function shareContent(
  title: string,
  message: string,
  url?: string
): Promise<void> {
  // TODO: Implementar con expo-share
}

/**
 * Abre un URL en el navegador
 */
export async function openURL(url: string): Promise<void> {
  // TODO: Implementar con expo-linking
}

/**
 * Obtiene la diferencia de tiempo en formato legible
 */
export function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  const weeks = Math.floor(diff / 604800000);

  if (minutes < 1) return 'Justo ahora';
  if (minutes < 60) return `hace ${minutes}m`;
  if (hours < 24) return `hace ${hours}h`;
  if (days < 7) return `hace ${days}d`;
  if (weeks < 4) return `hace ${weeks}w`;

  return formatDate(timestamp);
}

/**
 * Trunca un texto a X caracteres
 */
export function truncateText(text: string, limit: number = 100): string {
  if (text.length <= limit) return text;
  return text.substring(0, limit) + '...';
}

/**
 * Obtiene las iniciales de un nombre
 */
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}

/**
 * Validación de permisos
 */
export const permissions = {
  /**
   * Verifica si tiene permiso de cámara
   */
  hasCameraPermission: async (): Promise<boolean> => {
    // TODO: Implementar con expo-camera
    return true;
  },

  /**
   * Verifica si tiene permiso de ubicación
   */
  hasLocationPermission: async (): Promise<boolean> => {
    // TODO: Implementar con expo-location
    return true;
  },

  /**
   * Verifica si tiene permiso de notificaciones
   */
  hasNotificationPermission: async (): Promise<boolean> => {
    // TODO: Implementar con expo-notifications
    return true;
  },

  /**
   * Solicita permisos
   */
  requestPermissions: async (type: 'camera' | 'location' | 'notifications'): Promise<boolean> => {
    // TODO: Implementar
    return true;
  },
};

/**
 * Helpers de autenticación
 */
export const authHelpers = {
  /**
   * Genera un token demo
   */
  generateDemoToken: (userId: string): string => {
    return `demo-token-${userId}-${Date.now()}`;
  },

  /**
   * Decodifica un token (demo)
   */
  decodeToken: (token: string): any => {
    // En producción, usar jwt_decode
    return { userId: token.split('-')[2] };
  },

  /**
   * Verifica si un token es válido
   */
  isTokenValid: (token: string): boolean => {
    return !!token && token.startsWith('demo-token-');
  },
};

/**
 * Helpers de imagen
 */
export const imageHelpers = {
  /**
   * Obtiene el aspecto ratio de una imagen
   */
  getAspectRatio: (width: number, height: number): string => {
    const ratio = width / height;
    if (Math.abs(ratio - 1) < 0.1) return '1:1';
    if (Math.abs(ratio - 4 / 3) < 0.1) return '4:3';
    if (Math.abs(ratio - 16 / 9) < 0.1) return '16:9';
    return `${width}:${height}`;
  },

  /**
   * Redimensiona dimensiones mantiendo aspecto ratio
   */
  maintainAspectRatio: (
    originalWidth: number,
    originalHeight: number,
    maxWidth: number,
    maxHeight: number
  ): { width: number; height: number } => {
    const ratio = Math.min(maxWidth / originalWidth, maxHeight / originalHeight);
    return {
      width: originalWidth * ratio,
      height: originalHeight * ratio,
    };
  },
};

/**
 * Helpers de debug
 */
export const debugHelpers = {
  /**
   * Simula una API call
   */
  mockApiDelay: (ms: number = 1000): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, ms));
  },

  /**
   * Genera datos mock
   */
  generateMockData: (count: number) => {
    return Array.from({ length: count }, (_, i) => ({
      id: String(i),
      title: `Item ${i}`,
      timestamp: Date.now() - Math.random() * 86400000,
    }));
  },

  /**
   * Logs condicionales
   */
  log: (__DEV__: boolean, tag: string, message: any): void => {
    if (__DEV__) {
      console.log(`[${tag}]`, message);
    }
  },
};
