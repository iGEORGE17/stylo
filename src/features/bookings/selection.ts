import { MAX_SERVICES_PER_BOOKING } from '@/constants/salon';
import type { Service } from '@/types/domain';

/** "Haircut + Beard grooming": how a booking with several services is named everywhere. */
export function joinServiceNames(names: string[]): string {
  return names.join(' + ');
}

/** Adds a service to the selection, or removes it if it is already there. Order is kept. */
export function toggleServiceId(selected: string[], id: string, max = MAX_SERVICES_PER_BOOKING): string[] {
  if (selected.includes(id)) return selected.filter((candidate) => candidate !== id);
  if (selected.length >= max) return selected;
  return [...selected, id];
}

export interface ServiceSelection {
  /** In the order chosen. */
  services: Service[];
  name: string;
  durationMinutes: number;
  priceKobo: number;
}

/**
 * The chosen services from the current menu, with their combined length and price. Null when
 * nothing is chosen or a chosen service is no longer offered.
 */
export function summarizeSelection(ids: string[], menu: Service[]): ServiceSelection | null {
  const services = ids.map((id) => menu.find((service) => service.id === id && service.isActive));
  if (services.length === 0 || services.some((service) => service === undefined)) return null;
  const chosen = services as Service[];
  return {
    services: chosen,
    name: joinServiceNames(chosen.map((service) => service.name)),
    durationMinutes: chosen.reduce((total, service) => total + service.durationMinutes, 0),
    priceKobo: chosen.reduce((total, service) => total + service.priceKobo, 0),
  };
}
