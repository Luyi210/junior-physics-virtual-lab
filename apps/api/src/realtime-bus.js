/**
 * Pluggable classroom real-time event bus.
 * Uses an in-process topic registry by default and accepts an external adapter
 * (e.g. Redis Pub/Sub) for horizontal multi-replica deployments.
 */
export function createRealtimeBus(options = {}) {
  const adapter = options.adapter ?? null;
  const topics = new Map();

  const topicKey = (schoolId, classId) => `${schoolId}:${classId}`;

  function publish(schoolId, classId, event) {
    if (!schoolId || !classId) return;
    const key = topicKey(schoolId, classId);
    const payload = { ...event, schoolId, classId, timestamp: event.timestamp ?? new Date().toISOString() };
    if (adapter?.publish) {
      void Promise.resolve(adapter.publish(key, payload)).catch(() => undefined);
      return;
    }
    const listeners = topics.get(key);
    if (!listeners || !listeners.size) return;
    for (const listener of listeners) {
      try { listener(payload); } catch { /* isolate faulty subscriber */ }
    }
  }

  function subscribe(schoolId, classId, listener) {
    const key = topicKey(schoolId, classId);
    if (adapter?.subscribe) {
      return adapter.subscribe(key, listener);
    }
    let listeners = topics.get(key);
    if (!listeners) {
      listeners = new Set();
      topics.set(key, listeners);
    }
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) topics.delete(key);
    };
  }

  function subscriberCount(schoolId, classId) {
    return topics.get(topicKey(schoolId, classId))?.size ?? 0;
  }

  function close() {
    topics.clear();
    return adapter?.close?.();
  }

  return { publish, subscribe, subscriberCount, close };
}
