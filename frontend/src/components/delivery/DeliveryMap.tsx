'use client';

import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/hooks/useAuth';

interface DeliveryMapProps {
  orderId: string;
  initialLat?: number;
  initialLng?: number;
  simulatedPosition?: [number, number] | null;
  routeWaypoints?: [number, number][];
}

export default function DeliveryMap({
  orderId,
  initialLat = 28.4595,
  initialLng = 77.0266,
  simulatedPosition = null,
  routeWaypoints,
}: DeliveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const [position, setPosition] = useState<[number, number]>([initialLat, initialLng]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'simulated' | 'offline'>('connecting');
  const [lastUpdated, setLastUpdated] = useState<string>('Initializing GPS telemetry...');
  const { token } = useAuth();

  // 1. Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const riderIcon = L.divIcon({
      className: 'custom-rider-icon',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 42px; height: 42px;">
          <span style="position: absolute; width: 42px; height: 42px; border-radius: 9999px; background-color: rgba(16, 185, 129, 0.35); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
          <div style="width: 34px; height: 34px; border-radius: 9999px; background: linear-gradient(135deg, #059669, #10b981); border: 2.5px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.45); display: flex; align-items: center; justify-content: center; font-size: 18px; z-index: 10;">
            🛵
          </div>
        </div>
      `,
      iconSize: [42, 42],
      iconAnchor: [21, 21],
      popupAnchor: [0, -22],
    });

    const destinationIcon = L.divIcon({
      className: 'custom-dest-icon',
      html: `
        <div style="width: 28px; height: 28px; border-radius: 9999px; background: linear-gradient(135deg, #06b6d4, #0ea5e9); border: 2.5px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; font-size: 14px;">
          🏠
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    try {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: 15,
        zoomControl: true,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      if (routeWaypoints && routeWaypoints.length > 1) {
        const line = L.polyline(routeWaypoints, {
          color: '#10b981',
          weight: 4,
          opacity: 0.75,
          dashArray: '8, 8',
        }).addTo(map);
        routeLineRef.current = line;

        const destPoint = routeWaypoints[routeWaypoints.length - 1];
        L.marker(destPoint, { icon: destinationIcon })
          .addTo(map)
          .bindPopup('<div style="font-size:12px;font-weight:700;color:#0f172a;">Customer Dropoff</div>');
      }

      const marker = L.marker([initialLat, initialLng], { icon: riderIcon }).addTo(map);
      marker
        .bindPopup(
          `<div style="font-family: system-ui, sans-serif; font-size: 12px; color: #09090b; padding: 2px;">
            <div style="font-weight: 700; color: #059669; font-size: 13px; margin-bottom: 2px;">⚡ DrinkIt Express Partner</div>
            <div style="color: #52525b; line-height: 1.3;">En route with chilled beverages</div>
          </div>`
        )
        .openPopup();

      mapInstanceRef.current = map;
      markerRef.current = marker;

      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    } catch (err) {
      console.warn('Leaflet initialization warning:', err);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
        routeLineRef.current = null;
      }
    };
  }, [initialLat, initialLng, routeWaypoints]);

  // 2. React to external simulated coordinates smoothly
  useEffect(() => {
    if (!simulatedPosition) return;
    setPosition(simulatedPosition);
    setConnectionStatus('simulated');
    setLastUpdated(
      `Live Simulator • ${simulatedPosition[0].toFixed(4)}, ${simulatedPosition[1].toFixed(4)}`
    );
    if (markerRef.current) {
      markerRef.current.setLatLng(simulatedPosition);
    }
    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo(simulatedPosition, { animate: true, duration: 0.8 });
    }
  }, [simulatedPosition]);

  // 3. Real-time GPS Socket.io synchronization
  useEffect(() => {
    let socket: Socket | null = null;
    let isCancelled = false;

    try {
      const socketUrl =
        process.env.NEXT_PUBLIC_SOCKET_URL ||
        process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') ||
        'http://localhost:5000';

      socket = io(socketUrl, {
        transports: ['websocket', 'polling'],
        withCredentials: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 2000,
        timeout: 4000,
      });

      socket.on('connect', () => {
        if (isCancelled) return;
        setConnectionStatus('connected');
        setLastUpdated('Live GPS Telemetry Active');
        socket?.emit('join-order', { orderId, token });
      });

      socket.on('connect_error', () => {
        if (isCancelled) return;
        setConnectionStatus((prev) => (prev === 'simulated' ? 'simulated' : 'offline'));
        setLastUpdated((prev) =>
          prev.startsWith('Live Simulator') ? prev : 'Simulation Ready (Socket Offline)'
        );
      });

      socket.on('partnerLocationUpdate', (data: { lat: number; lng: number }) => {
        if (isCancelled || !data?.lat || !data?.lng) return;

        const newPos: [number, number] = [data.lat, data.lng];
        setPosition(newPos);
        setConnectionStatus('connected');
        setLastUpdated(
          `Rider at ${data.lat.toFixed(4)}, ${data.lng.toFixed(4)} (${new Date().toLocaleTimeString()})`
        );

        if (markerRef.current) {
          markerRef.current.setLatLng(newPos);
        }
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo(newPos, { animate: true, duration: 0.9 });
        }
      });
    } catch {
      // Ignore socket errors
    }

    return () => {
      isCancelled = true;
      if (socket) {
        socket.off('connect');
        socket.off('connect_error');
        socket.off('partnerLocationUpdate');
        try {
          socket.disconnect();
        } catch {}
      }
    };
  }, [orderId, token]);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden relative z-0 shadow-lg bg-slate-950">
      {/* Status Bar Overlay */}
      <div className="absolute top-3 right-3 z-[500] bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/15 text-[11px] font-mono flex items-center gap-2 shadow-lg">
        <span
          className={`w-2 h-2 rounded-full ${
            connectionStatus === 'connected' || connectionStatus === 'simulated'
              ? 'bg-emerald-400 animate-ping'
              : connectionStatus === 'connecting'
              ? 'bg-amber-400 animate-pulse'
              : 'bg-slate-400'
          }`}
        />
        <span
          className={
            connectionStatus === 'connected' || connectionStatus === 'simulated'
              ? 'text-emerald-400'
              : connectionStatus === 'connecting'
              ? 'text-amber-400'
              : 'text-slate-300'
          }
        >
          {lastUpdated}
        </span>
      </div>

      {/* Rider Telemetry Badge */}
      <div className="absolute bottom-3 left-3 z-[500] bg-slate-950/85 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15 text-[11px] font-mono text-slate-200 flex items-center gap-3">
        <span>📍 {position[0].toFixed(4)}, {position[1].toFixed(4)}</span>
        <span className="text-slate-500">|</span>
        <span className="text-emerald-400 font-bold">12-Min Express Radar</span>
      </div>

      {/* Map DOM Target */}
      <div
        ref={mapContainerRef}
        className="h-72 sm:h-80 w-full bg-slate-900"
        style={{ minHeight: '288px', width: '100%' }}
      />
    </div>
  );
}
