import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { authStorage } from '../../auth/store/authStorage';
import type {
  DriverConnectionChangedPayload,
  DriverLocationProperties,
  LiveMapMetrics,
} from '../../../core/map/interfaces/live-map.interface';

interface UseLiveMapSocketOptions {
  onDriverLocationUpdated?: (data: {
    driverId: string;
    latitude: number;
    longitude: number;
    availabilityStatus?: 'online' | 'in_trip' | 'offline';
    properties?: Partial<DriverLocationProperties>;
  }) => void;
  onDriverConnectionChanged?: (data: DriverConnectionChangedPayload) => void;
  onMetricsUpdated?: (data: Partial<LiveMapMetrics>) => void;
  onTripStatusUpdated?: (tripData: unknown) => void;
  onReconnect?: () => void;
}

export const useLiveMapSocket = ({
  onDriverLocationUpdated,
  onDriverConnectionChanged,
  onMetricsUpdated,
  onTripStatusUpdated,
  onReconnect,
}: UseLiveMapSocketOptions = {}) => {
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef({
    onDriverLocationUpdated,
    onDriverConnectionChanged,
    onMetricsUpdated,
    onTripStatusUpdated,
    onReconnect,
  });

  useEffect(() => {
    handlersRef.current = {
      onDriverLocationUpdated,
      onDriverConnectionChanged,
      onMetricsUpdated,
      onTripStatusUpdated,
      onReconnect,
    };
  }, [
    onDriverLocationUpdated,
    onDriverConnectionChanged,
    onMetricsUpdated,
    onTripStatusUpdated,
    onReconnect,
  ]);

  useEffect(() => {
    const token = authStorage.getAccessToken();
    if (!token) return;

    const apiUrl = import.meta.env.VITE_API_URL || 'https://transfer-black-api.onrender.com/api/v1';
    const baseUrl = apiUrl.replace(/\/api\/v1\/?$/, '');

    const socket = io(baseUrl, {
      auth: {
        token,
      },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:admin');
    });

    socket.on('reconnect', () => {
      handlersRef.current.onReconnect?.();
    });

    socket.on('driver.location.updated', (data) => {
      handlersRef.current.onDriverLocationUpdated?.(data);
    });

    socket.on('admin:driver:connection_changed', (data: DriverConnectionChangedPayload) => {
      handlersRef.current.onDriverConnectionChanged?.(data);
    });

    socket.on('dashboard.metrics.updated', (data) => {
      handlersRef.current.onMetricsUpdated?.(data);
    });

    const tripEvents = [
      'trip.searching',
      'trip.assigned',
      'trip.driver_arriving',
      'trip.driver_arrived',
      'trip.in_progress',
      'trip.completed',
      'trip.cancelled',
      'trip:status_changed',
    ];

    tripEvents.forEach((eventName) => {
      socket.on(eventName, (data) => {
        handlersRef.current.onTripStatusUpdated?.(data);
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  return {
    socketRef,
  };
};
