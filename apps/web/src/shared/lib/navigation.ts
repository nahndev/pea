import { NAV_SECTIONS } from './navigation.constants';

export const isNavItemActive = (href: string, pathname: string, isExact = false) =>
  pathname === href || (!isExact && pathname.startsWith(`${href}/`));

/** Section of the menu item `pathname` is in, e.g. `/jobs/1` → `Automation` */
export const navSectionOf = (pathname: string) =>
  NAV_SECTIONS.find(({ items }) => items.some(({ href }) => isNavItemActive(href, pathname)))?.title;
