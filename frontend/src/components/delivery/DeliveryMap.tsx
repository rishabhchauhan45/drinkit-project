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
}

export default function DeliveryMap({
  orderId,
  initialLat = 28.4595,
  initialLng = 77.0266,
}: DeliveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const [position, setPosition] = useState<[number, number]>([initialLat, initialLng]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [lastUpdated, setLastUpdated] = useState<string>('Initializing GPS telemetry...');
  const { token } = useAuth();

  // 1. Initialize Leaflet Map (Pure Leaflet - React 18 & 19 compatible)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Custom pulse scooter delivery rider pin
    const riderIcon = L.divIcon({
      className: 'custom-rider-icon',
      html: `
        <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px;">
          <span style="position: absolute; width: 40px; height: 40px; border-radius: 9999px; background-color: rgba(16, 185, 129, 0.35); animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
          <div style="width: 34px; height: 34px; border-radius: 9999px; background: linear-gradient(135deg, #059669, #10b981); border: 2.5px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.35); display: flex; align-items: center; justify-content: center; font-size: 18px; z-index: 10;">
            🛵
          </div>
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      popupAnchor: [0, -22],
    });

    try {
      // Destroy any leftover instance on container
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
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([initialLat, initialLng], { icon: riderIcon }).addTo(map);
      marker.bindPopup(`
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #09090b; padding: 2px;">
          <div style="font-weight: 700; color: #059669; font-size: 13px; margin-bottom: 2px;">⚡ DrinkIt Express Partner</div>
          <div style="color: #52525b; line-height: 1.3;">En route with cold beverages</div>
        </div>
      `).openPopup();

      mapInstanceRef.current = map;
      markerRef.current = marker;

      // Invalidate size after small timeout so Leaflet tiles fill the container properly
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
      }
    };
  }, [initialLat, initialLng]);

  // 2. Real-time GPS Socket.io synchronization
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
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
        timeout: 5000,
      });

      socket.on('connect', () => {
        if (isCancelled) return;
        setConnectionStatus('connected');
        setLastUpdated('Live GPS Telemetry Active');
        console.log('🔌 Connected to live delivery tracking socket');
        socket?.emit('join-order', { orderId, token });
      });

      socket.on('connect_error', (err) => {
        if (isCancelled) return;
        setConnectionStatus('offline');
        setLastUpdated('GPS Offline (Simulation Ready)');
        // Non-blocking log to avoid dev console spam
        console.warn('Live tracking socket offline:', err.message);
      });

      socket.on('partnerLocationUpdate', (data: { lat: number; lng: number; timestamp?: string }) => {
        if (isCancelled || !data?.lat || !data?.lng) return;

        const newPos: [number, number] = [data.lat, data.lng];
        setPosition(newPos);
        setConnectionStatus('connected');
        setLastUpdated(`Rider at ${data.lat.toFixed(4)}, ${data.lng.toFixed(4)} (${new Date().toLocaleTimeString()})`);

        if (markerRef.current) {
          markerRef.current.setLatLng(newPos);
        }
        if (mapInstanceRef.current) {
          mapInstanceRef.current.panTo(newPos, { animate: true, duration: 1.0 });
        }
      });
    } catch (err) {
      console.warn('Socket connection error:', err);
    }

    return () => {
      isCancelled = true;
      if (socket) {
        socket.off('connect');
        socket.off('connect_error');
        socket.off('partnerLocationUpdate');
        // Only disconnect cleanly if open or connecting
        try {
          socket.disconnect();
        } catch {}
      }
    };
  }, [orderId, token]);

  return (
    <div className="rounded-xl border border-zinc-800 overflow-hidden relative z-0 shadow-lg bg-zinc-950">
      {/* Status Bar Overlay */}
      <div className="absolute top-3 right-3 z-[500] bg-black/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-zinc-700/80 text-[11px] font-mono flex items-center gap-2 shadow-lg">
        <span
          className={`w-2 h-2 rounded-full ${
            connectionStatus === 'connected'
              ? 'bg-emerald-400 animate-ping'
              : connectionStatus === 'connecting'
              ? 'bg-amber-400 animate-pulse'
              : 'bg-zinc-500'
          }`}
        />
        <span
          className={
            connectionStatus === 'connected'
              ? 'text-emerald-400'
              : connectionStatus === 'connecting'
              ? 'text-amber-400'
              : 'text-zinc-400'
          }
        >
          {lastUpdated}
        </span>
      </div>

      {/* Rider Telemetry Badge */}
      <div className="absolute bottom-3 left-3 z-[500] bg-black/85 backdrop-blur-md px-3 py-1 rounded-lg border border-zinc-700/80 text-[11px] font-mono text-zinc-300 flex items-center gap-3">
        <span>📍 {position[0].toFixed(4)}, {position[1].toFixed(4)}</span>
        <span className="text-zinc-500">|</span>
        <span className="text-emerald-400 font-semibold">10-Min Express Delivery</span>
      </div>

      {/* Map DOM Target */}
      <div
        ref={mapContainerRef}
        className="h-80 w-full bg-zinc-900"
        style={{ minHeight: '320px', width: '100%' }}
      />
    </div>
  );
}
