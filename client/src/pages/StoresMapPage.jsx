import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { api } from '../lib/api.js';
import { Link } from 'react-router-dom';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const STATUS_COLOR = { active: '#22c55e', maintenance: '#f97316', closed: '#ef4444' };
const STATUS_LABEL = { active: 'Open', maintenance: 'Reconstruction', closed: 'Closed' };
const STATUS_BG    = { active: 'bg-green-100 text-green-700', maintenance: 'bg-orange-100 text-orange-700', closed: 'bg-red-100 text-red-700' };

function makeIcon(status) {
  const color = STATUS_COLOR[status] ?? '#6b7280';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 40" width="28" height="40">
      <path d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 26 14 26S28 24.5 28 14C28 6.3 21.7 0 14 0z"
            fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="14" cy="14" r="5.5" fill="white"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -42],
  });
}

function FitBounds({ stores }) {
  const map = useMap();
  useEffect(() => {
    if (stores.length === 0) return;
    const bounds = L.latLngBounds(
      stores.map((s) => [s.location.coordinates[1], s.location.coordinates[0]])
    );
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [stores, map]);
  return null;
}

function FlyTo({ store }) {
  const map = useMap();
  useEffect(() => {
    if (!store) return;
    map.flyTo(
      [store.location.coordinates[1], store.location.coordinates[0]],
      13,
      { duration: 0.8 }
    );
  }, [store, map]);
  return null;
}

export default function StoresMapPage() {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/stores').then(({ data }) => {
      setStores(data.data.stores);
      setLoading(false);
    });
  }, []);

  const counts = useMemo(() => ({
    all:         stores.length,
    active:      stores.filter((s) => s.status === 'active').length,
    maintenance: stores.filter((s) => s.status === 'maintenance').length,
    closed:      stores.filter((s) => s.status === 'closed').length,
  }), [stores]);

  const visible = useMemo(() => {
    let list = filter === 'all' ? stores : stores.filter((s) => s.status === filter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.province?.toLowerCase().includes(q) ||
          s.address?.toLowerCase().includes(q),
      );
    }
    return list;
  }, [stores, filter, search]);

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <div className="border-b bg-white px-4 py-3 shadow-sm shrink-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-brand-600 hover:underline text-sm font-medium">← Back</Link>
            <h1 className="text-lg font-bold text-gray-800">Bhat-Bhateni Stores across Nepal</h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-green-500 inline-block"/> Open</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-orange-500 inline-block"/> Reconstruction</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-red-500 inline-block"/> Closed</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* ── Sidebar ─────────────────────────────────────────── */}
        <div className="flex w-80 shrink-0 flex-col border-r bg-white overflow-hidden">

          {/* Search box */}
          <div className="border-b px-3 py-2 shrink-0">
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5">
              <span className="text-gray-400 text-sm">🔍</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, city, province…"
                className="flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="text-gray-400 hover:text-gray-600 text-xs"
                >✕</button>
              )}
            </div>
          </div>

          {/* Filter tabs */}
          <div className="flex border-b shrink-0">
            {['all', 'active', 'maintenance', 'closed'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-2 text-[11px] font-semibold capitalize transition-colors ${
                  filter === f
                    ? 'border-b-2 border-brand-500 text-brand-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {f === 'maintenance' ? 'Reconstr.' : f}<br/>
                <span className="text-[10px] font-normal">({counts[f]})</span>
              </button>
            ))}
          </div>

          {/* Store list — scrollable */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse border-b p-3">
                  <div className="h-4 w-3/4 rounded bg-gray-100 mb-1.5" />
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                </div>
              ))
            ) : visible.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">
                No stores match your search.
              </div>
            ) : (
              visible.map((store) => (
                <button
                  key={store._id}
                  onClick={() => setSelected(store)}
                  className={`w-full border-b p-3 text-left hover:bg-gray-50 transition-colors ${
                    selected?._id === store._id
                      ? 'bg-brand-50 border-l-4 border-l-brand-500'
                      : 'border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {store.name.replace('Bhat-Bhateni ', '')}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">{store.city} · {store.province}</p>
                      {store.statusNote && store.status === 'maintenance' && (
                        <p className="mt-1 text-[11px] text-orange-600 line-clamp-2 leading-snug">
                          {store.statusNote}
                        </p>
                      )}
                      {store.statusNote && store.status === 'active' && store.statusNote.startsWith('Reopened') && (
                        <p className="mt-1 text-[11px] text-green-600 line-clamp-1 leading-snug">
                          {store.statusNote.split(' ').slice(0, 3).join(' ')}
                        </p>
                      )}
                    </div>
                    <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${STATUS_BG[store.status]}`}>
                      {STATUS_LABEL[store.status]}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Stats footer */}
          <div className="border-t bg-gray-50 px-4 py-3 shrink-0">
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-lg font-bold text-green-600">{counts.active}</div>
                <div className="text-gray-400">Open</div>
              </div>
              <div>
                <div className="text-lg font-bold text-orange-500">{counts.maintenance}</div>
                <div className="text-gray-400">Reconstr.</div>
              </div>
              <div>
                <div className="text-lg font-bold text-gray-600">{counts.all}</div>
                <div className="text-gray-400">Total</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Map ─────────────────────────────────────────────── */}
        <div className="flex-1 relative">
          {loading ? (
            <div className="flex h-full items-center justify-center text-gray-400">
              Loading map…
            </div>
          ) : (
            <MapContainer
              center={[28.1, 83.9]}
              zoom={7}
              style={{ height: '100%', width: '100%' }}
              zoomControl={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds stores={stores} />
              {selected && <FlyTo store={selected} />}

              {visible.map((store) => (
                <Marker
                  key={store._id}
                  position={[store.location.coordinates[1], store.location.coordinates[0]]}
                  icon={makeIcon(store.status)}
                  eventHandlers={{ click: () => setSelected(store) }}
                >
                  <Popup maxWidth={300} minWidth={220}>
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <strong className="text-sm leading-snug">{store.name}</strong>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BG[store.status]}`}>
                          {STATUS_LABEL[store.status]}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mb-1">{store.address}</p>
                      <p className="text-xs text-gray-400">{store.city}, {store.province}</p>
                      {store.phone && (
                        <p className="text-xs text-gray-500 mt-1">📞 {store.phone}</p>
                      )}
                      {store.statusNote && (
                        <p className={`mt-2 rounded p-1.5 text-xs ${
                          store.status === 'maintenance'
                            ? 'bg-orange-50 text-orange-700'
                            : 'bg-green-50 text-green-700'
                        }`}>
                          {store.statusNote}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          )}
        </div>
      </div>
    </div>
  );
}
