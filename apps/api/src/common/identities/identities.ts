/** An identity value by type and value, e.g. `tid` / `33c1…` */
export interface IdentityFilter {
  type: string;
  value: string;
}

/** `[identity:<type>:<value>]`, the description of an `IDENTITY` subject */
export const identityToken = ({ type, value }: IdentityFilter): string => `[identity:${type}:${value}]`;
