/** `Ada Lovelace` → `AL`, `Administrator` → `AD` */
export function userInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.length > 1 ? words[0]!.charAt(0) + words[1]!.charAt(0) : (words[0] ?? '').slice(0, 2);
  return initials.toUpperCase();
}
