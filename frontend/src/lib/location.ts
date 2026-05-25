export function formatLocation(full: string) {
  const parts = full.split(',').map((p) => p.trim());

  if (
    parts.length >= 2 &&
    /^\d+$/.test(parts[0]) &&
    /^[A-Za-z]/.test(parts[1])
  ) {
    const name = `${parts[0]} ${parts[1]}`;
    const address = parts.slice(2).join(', ') || null;
    return { name, address };
  }

  const name = parts[0];
  const rest = parts.slice(1).join(', ');
  if (rest.length > 0 && /^\d/.test(parts[1] || '')) {
    const streetNum = parts[1];
    const streetName = parts.slice(2).join(', ');
    return { name, address: `${streetNum}, ${streetName}` };
  }
  return { name, address: rest || null };
}
