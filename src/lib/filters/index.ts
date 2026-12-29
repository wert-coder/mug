import type { FilterDef } from '../../types';
import { CUTE_FILTERS } from './cute';
import { COOL_FILTERS } from './cool';
import { DREAMY_FILTERS } from './dreamy';
import { RETRO_FILTERS } from './retro';
import { WILD_FILTERS } from './wild';

export { CATEGORIES } from './helpers';

/** Curated filter deck, ordered for browsing: clean → dreamy → retro → wild → cute → cool. */
export const FILTERS: FilterDef[] = [
  ...DREAMY_FILTERS,
  ...RETRO_FILTERS,
  ...WILD_FILTERS,
  ...CUTE_FILTERS,
  ...COOL_FILTERS,
];
