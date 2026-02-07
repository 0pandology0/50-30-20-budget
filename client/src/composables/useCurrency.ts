export function useCurrency() {
  const formatCents = (cents: number): string => {
    return (cents / 100).toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    });
  };

  const parseDollars = (dollars: string | number): number => {
    const num = typeof dollars === 'string' ? parseFloat(dollars.replace(/[^0-9.-]/g, '')) : dollars;
    return Math.round(num * 100);
  };

  const centsToDollars = (cents: number): string => {
    return (cents / 100).toFixed(2);
  };

  return { formatCents, parseDollars, centsToDollars };
}
