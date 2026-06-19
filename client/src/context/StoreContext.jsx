import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const StoreContext = createContext(null);

const GEO_CACHE_KEY = 'bbsm_geo_cache';
const GEO_TTL_MS = 30 * 60 * 1000; // 30 min
const STORE_KEY = 'bbsm_selected_store';

export function StoreProvider({ children }) {
  const [selectedStore, setSelectedStore] = useState(() => {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch { return null; }
  });
  const [nearbyStores, setNearbyStores] = useState([]);
  const [requiresChoice, setRequiresChoice] = useState(false);
  const [geoStatus, setGeoStatus] = useState('idle'); // idle | loading | granted | denied

  useEffect(() => {
    detectStore();
  }, []);

  const detectStore = async () => {
    // Check geo cache
    try {
      const cached = JSON.parse(localStorage.getItem(GEO_CACHE_KEY));
      if (cached && Date.now() - cached.ts < GEO_TTL_MS) {
        await fetchNearby(cached.lat, cached.lng);
        return;
      }
    } catch { /* ignore */ }

    if (!navigator.geolocation) {
      loadAllStores();
      return;
    }

    setGeoStatus('loading');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        localStorage.setItem(GEO_CACHE_KEY, JSON.stringify({ lat, lng, ts: Date.now() }));
        setGeoStatus('granted');
        await fetchNearby(lat, lng);
      },
      () => {
        setGeoStatus('denied');
        loadAllStores();
      },
      { timeout: 8000 },
    );
  };

  const fetchNearby = async (lat, lng) => {
    try {
      const { data } = await api.get(`/stores/nearby?lat=${lat}&lng=${lng}`);
      const { stores, requiresExplicitChoice } = data.data;
      setNearbyStores(stores);
      setRequiresChoice(requiresExplicitChoice);

      // Validate cached store is still in the fresh list (guards against re-seeds)
      const cachedStillValid = selectedStore && stores.find((s) => s._id === selectedStore._id);

      if (!requiresExplicitChoice && !cachedStillValid) {
        const nearest = stores.find((s) => s.withinDeliveryZone) ?? stores[0];
        if (nearest) selectStore(nearest);
      }
    } catch { loadAllStores(); }
  };

  const loadAllStores = async () => {
    try {
      const { data } = await api.get('/stores');
      const stores = data.data.stores;
      setNearbyStores(stores);
      // Validate cached store still exists; replace if stale
      if (selectedStore) {
        const stillValid = stores.find((s) => s._id === selectedStore._id);
        if (!stillValid) {
          selectStore(stores[0]);
        }
      } else if (stores.length > 0) {
        selectStore(stores[0]);
      }
    } catch { /* ignore */ }
  };

  const selectStore = (store) => {
    setSelectedStore(store);
    setRequiresChoice(false);
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  };

  return (
    <StoreContext.Provider value={{ selectedStore, nearbyStores, requiresChoice, geoStatus, selectStore, detectStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) { throw new Error('useStore must be inside StoreProvider'); }
  return ctx;
};
