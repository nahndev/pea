const SPEED = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/** Megabits per second, as speed tests show it */
export const formatMbps = (bytesPerSecond: number) => `${SPEED.format((bytesPerSecond * 8) / 1_000_000)} Mbps`;

/** The steady speed, or the average one on runs saved before it */
export const speedOf = ({ steadyBytesPerSecond, bytesPerSecond }: { steadyBytesPerSecond: number | null; bytesPerSecond: number | null }) => steadyBytesPerSecond ?? bytesPerSecond ?? 0;
