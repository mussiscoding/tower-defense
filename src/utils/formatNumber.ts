const withSuffix = (val: number, suffix: string): string => {
  const str = val.toFixed(1);
  return str.endsWith(".0") ? `${Math.floor(val)}${suffix}` : `${str}${suffix}`;
};

export const formatNumber = (num: number): string => {
  const n = Math.floor(num);
  if (n >= 10_000_000_000_000_000) return withSuffix(Math.floor(n / 100_000_000_000_000) / 10, "Q");
  if (n >= 10_000_000_000_000) return withSuffix(Math.floor(n / 100_000_000_000) / 10, "T");
  if (n >= 10_000_000_000) return withSuffix(Math.floor(n / 100_000_000) / 10, "B");
  if (n >= 10_000_000) return withSuffix(Math.floor(n / 100_000) / 10, "M");
  if (n >= 10_000) return withSuffix(Math.floor(n / 100) / 10, "K");
  return n.toLocaleString();
};
