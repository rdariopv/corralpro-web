import { LatamCountry } from '../models/api.models';

export const LATAM_COUNTRIES_FALLBACK: LatamCountry[] = [
  { code: 'BO', name: 'Bolivia', phoneDialCode: '+591', phonePlaceholder: '71234567', phoneRegex: '^[67]\\d{7}$', defaultTimeZone: 'America/La_Paz', currencyCode: 'BOB' },
  { code: 'PY', name: 'Paraguay', phoneDialCode: '+595', phonePlaceholder: '981123456', phoneRegex: '^9\\d{8}$', defaultTimeZone: 'America/Asuncion', currencyCode: 'PYG' },
  { code: 'AR', name: 'Argentina', phoneDialCode: '+54', phonePlaceholder: '91112345678', phoneRegex: '^9?\\d{10}$', defaultTimeZone: 'America/Argentina/Buenos_Aires', currencyCode: 'ARS' },
  { code: 'UY', name: 'Uruguay', phoneDialCode: '+598', phonePlaceholder: '99123456', phoneRegex: '^9\\d{7}$', defaultTimeZone: 'America/Montevideo', currencyCode: 'UYU' },
  { code: 'BR', name: 'Brasil', phoneDialCode: '+55', phonePlaceholder: '11912345678', phoneRegex: '^\\d{10,11}$', defaultTimeZone: 'America/Sao_Paulo', currencyCode: 'BRL' },
  { code: 'CL', name: 'Chile', phoneDialCode: '+56', phonePlaceholder: '912345678', phoneRegex: '^9\\d{8}$', defaultTimeZone: 'America/Santiago', currencyCode: 'CLP' },
  { code: 'PE', name: 'Perú', phoneDialCode: '+51', phonePlaceholder: '987654321', phoneRegex: '^9\\d{8}$', defaultTimeZone: 'America/Lima', currencyCode: 'PEN' },
  { code: 'CO', name: 'Colombia', phoneDialCode: '+57', phonePlaceholder: '3001234567', phoneRegex: '^3\\d{9}$', defaultTimeZone: 'America/Bogota', currencyCode: 'COP' },
  { code: 'EC', name: 'Ecuador', phoneDialCode: '+593', phonePlaceholder: '991234567', phoneRegex: '^9\\d{8}$', defaultTimeZone: 'America/Guayaquil', currencyCode: 'USD' },
  { code: 'VE', name: 'Venezuela', phoneDialCode: '+58', phonePlaceholder: '4121234567', phoneRegex: '^4\\d{9}$', defaultTimeZone: 'America/Caracas', currencyCode: 'VES' },
  { code: 'MX', name: 'México', phoneDialCode: '+52', phonePlaceholder: '5512345678', phoneRegex: '^\\d{10}$', defaultTimeZone: 'America/Mexico_City', currencyCode: 'MXN' },
  { code: 'CR', name: 'Costa Rica', phoneDialCode: '+506', phonePlaceholder: '88881234', phoneRegex: '^[5-8]\\d{7}$', defaultTimeZone: 'America/Costa_Rica', currencyCode: 'CRC' },
  { code: 'PA', name: 'Panamá', phoneDialCode: '+507', phonePlaceholder: '61234567', phoneRegex: '^6\\d{7}$', defaultTimeZone: 'America/Panama', currencyCode: 'PAB' },
  { code: 'DO', name: 'Rep. Dominicana', phoneDialCode: '+1', phonePlaceholder: '8091234567', phoneRegex: '^8[024]9\\d{7}$', defaultTimeZone: 'America/Santo_Domingo', currencyCode: 'DOP' },
  { code: 'GT', name: 'Guatemala', phoneDialCode: '+502', phonePlaceholder: '51234567', phoneRegex: '^[345]\\d{7}$', defaultTimeZone: 'America/Guatemala', currencyCode: 'GTQ' }
];
