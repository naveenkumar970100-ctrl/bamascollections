import { EventEmitter } from 'events';

export type RealtimeEventName =
  | 'order:new'
  | 'order:updated'
  | 'order:deleted'
  | 'inquiry:new'
  | 'inquiry:updated'
  | 'product:updated'
  | 'payment:updated'
  | 'config:updated'
  | 'notification:new';

type BusPayload = {
  event: RealtimeEventName;
  data: any;
  timestamp: number;
};

const globalBus = globalThis as unknown as {
  __bamasRealtimeBus?: EventEmitter;
};

function getBus(): EventEmitter {
  if (!globalBus.__bamasRealtimeBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalBus.__bamasRealtimeBus = emitter;
  }
  return globalBus.__bamasRealtimeBus;
}

export function emitRealtime(event: RealtimeEventName, data: any) {
  try {
    getBus().emit('realtime', {
      event,
      data,
      timestamp: Date.now(),
    } satisfies BusPayload);
  } catch {
    // Non-blocking
  }
}

export function subscribeRealtime(listener: (payload: BusPayload) => void): () => void {
  const bus = getBus();
  bus.on('realtime', listener);
  return () => {
    bus.off('realtime', listener);
  };
}
