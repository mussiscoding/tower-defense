const withSuffix = (val: number, suffix: string): string => {
  const str = val.toFixed(1);
  return str.endsWith(".0") ? `${Math.floor(val)}${suffix}` : `${str}${suffix}`;
};

// Short-scale suffixes, largest first: quintillion is Qi, sextillion s,
// septillion S (the common idle-game shorthand).
const SUFFIXES: [string, number][] = [
  ["D", 1e33],
  ["N", 1e30],
  ["O", 1e27],
  ["S", 1e24],
  ["s", 1e21],
  ["Qi", 1e18],
  ["Q", 1e15],
  ["T", 1e12],
  ["B", 1e9],
  ["M", 1e6],
  ["K", 1e3],
];

/** Switches to a suffix at 10 of its unit: 9,999 then 10K, 9999.9K then 10M. */
export const formatNumber = (num: number): string => {
  const n = Math.floor(num);
  for (const [suffix, unit] of SUFFIXES) {
    // The nudge stops float error flooring 8e28 to 79.9O.
    if (n >= unit * 10) return withSuffix(Math.floor((n / (unit / 10)) * (1 + 1e-12)) / 10, suffix);
  }
  return n.toLocaleString();
};
