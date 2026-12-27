/** Tag set name with the characters file systems reject replaced (R-5.9.1). */
export function safeFileName(name: string): string {
  const safe = name
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '');
  return safe || 'tagset';
}
