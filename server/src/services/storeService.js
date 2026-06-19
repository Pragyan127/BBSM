import { Store } from '../models/Store.js';

const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findNearbyStores(lat, lng) {
  const stores = await Store.find({ isActive: true }).lean();

  const withDistance = stores
    .map((s) => ({
      ...s,
      distanceKm: parseFloat(
        haversineKm(lat, lng, s.location.coordinates[1], s.location.coordinates[0]).toFixed(2),
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const serviceable = withDistance.map((s) => ({
    ...s,
    withinDeliveryZone: s.distanceKm <= s.deliveryRadiusKm,
  }));

  // Multi-store ambiguity rule from spec
  const inZone = serviceable.filter((s) => s.withinDeliveryZone);
  let requiresExplicitChoice = false;
  let candidates = [];

  if (inZone.length >= 2) {
    const gap = inZone[1].distanceKm - inZone[0].distanceKm;
    if (gap <= 5) {
      requiresExplicitChoice = true;
      candidates = inZone.slice(0, 2).map((s) => s.code);
    }
  }

  return { stores: serviceable, requiresExplicitChoice, candidates };
}
