/** A dimension value by type and value, e.g. `tid` / `33c1…` */
export interface DimensionFilter {
  type: string;
  value: string;
}

/** `[dimension:<type>:<value>]`, the description of a `DIMENSION` subject */
export const dimensionToken = ({ type, value }: DimensionFilter): string => `[dimension:${type}:${value}]`;
