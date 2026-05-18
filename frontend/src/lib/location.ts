export function formatLocation(full: string) {
  const parts = full.split(',').map(p => p.trim());
  const name = parts[0];
  const rest = parts.slice(1).join(', ');
  if (rest.length > 0 && /^\d/.test(parts[1].trim())) {
    const streetNum = parts[1].trim();
    const streetName = parts.length > 2 ? parts.slice(2).join(', ') : '';
    return { name, address: `${streetNum} ${streetName}` };
  }
  return { name, address: rest || null };
}
