import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseEnabled = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseEnabled ? createClient(url!, anonKey!) : null;

// výpočet CZ IBAN z čísla účtu a kódu banky (mod 97)
export function computeCzIban(accountNumber: string, bankCode: string): string {
  if (!accountNumber || !bankCode) return '';
  const clean = accountNumber.replace(/\s+/g, '');
  let prefix = '';
  let rest = clean;
  if (clean.includes('-')) {
    const parts = clean.split('-');
    prefix = parts[0];
    rest = parts[1];
  }
  prefix = prefix.padStart(6, '0');
  rest = rest.padStart(10, '0');
  const bban = `${bankCode}${prefix}${rest}`;
  const rearranged = `${bban}123500`;
  let remainder = 0;
  for (const ch of rearranged) {
    remainder = (remainder * 10 + parseInt(ch, 10)) % 97;
  }
  const check = (98 - remainder) % 97;
  return `CZ${String(check).padStart(2, '0')}${bban}`;
}

export function buildSpdString(
  iban: string,
  amountCzk: number,
  variableSymbol: string,
  message: string,
): string {
  if (!iban) return '';
  const amount = amountCzk.toFixed(2);
  const parts = ['SPD', '1.0', `ACC:${iban}`, `AM:${amount}`, 'CC:CZK'];
  if (variableSymbol) parts.push(`X-VS:${variableSymbol}`);
  if (message) parts.push(`MSG:${message.toUpperCase()}`);
  return parts.join('*');
}
