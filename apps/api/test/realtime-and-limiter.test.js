import test from "node:test";
import assert from "node:assert/strict";
import { createRealtimeBus } from "../src/realtime-bus.js";
import { createRateLimiter } from "../src/rate-limiter.js";

test("realtime bus isolates tenants and classes and cleans up on unsubscribe", () => {
  const bus = createRealtimeBus();
  const receivedA = [];
  const receivedB = [];

  const unsubA = bus.subscribe("school-1", "class-801", (ev) => receivedA.push(ev));
  const unsubB = bus.subscribe("school-2", "class-801", (ev) => receivedB.push(ev));

  bus.publish("school-1", "class-801", { type: "session.event", sessionId: "s-1" });
  assert.equal(receivedA.length, 1);
  assert.equal(receivedA[0].sessionId, "s-1");
  assert.equal(receivedB.length, 0);
  assert.equal(bus.subscriberCount("school-1", "class-801"), 1);

  unsubA();
  assert.equal(bus.subscriberCount("school-1", "class-801"), 0);
  bus.publish("school-1", "class-801", { type: "session.event", sessionId: "s-2" });
  assert.equal(receivedA.length, 1);
  unsubB();
  bus.close();
});

test("rate limiter enforces sliding window and supports external store adapter", async () => {
  const localLimiter = createRateLimiter({ windowMs: 60_000, max: 2 });
  assert.equal((await localLimiter.check("ip:1")).allowed, true);
  assert.equal((await localLimiter.check("ip:1")).allowed, true);
  const third = await localLimiter.check("ip:1");
  assert.equal(third.allowed, false);
  assert.equal(third.remaining, 0);
  assert.equal((await localLimiter.check("ip:2")).allowed, true);

  // Simulated Redis external store adapter
  const redisCounts = new Map();
  const redisLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 1,
    store: {
      async increment(key, windowMs) {
        const next = (redisCounts.get(key) ?? 0) + 1;
        redisCounts.set(key, next);
        return { count: next, resetAt: Date.now() + windowMs };
      }
    }
  });
  assert.equal((await redisLimiter.check("school:1")).allowed, true);
  assert.equal((await redisLimiter.check("school:1")).allowed, false);
});
