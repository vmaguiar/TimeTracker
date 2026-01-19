export class TimerEngine {
  constructor(activityIds) {
    this.activityIds = activityIds;
    this.resetSession();
    this.lastTick = performance.now();
  }

  resetSession() {
    this.times = {};
    this.sessions = [];
    this.activeSession = null;

    this.activityIds.forEach(id => {
      this.times[id] = 0;
    });
  }

  setActive(activityId) {
    const now = performance.now();

    if (this.activeSession) {
      this.activeSession.end = now;
    }

    this.activeSession = {
      activityId,
      start: now,
      end: null
    };

    this.sessions.push(this.activeSession);
    this.lastTick = now;
  }

  tick(now) {
    if (!this.activeSession) {
      this.lastTick = now;
      return;
    }

    const delta = (now - this.lastTick) / 1000;
    this.lastTick = now;

    if (delta > 0) {
      this.times[this.activeSession.activityId] += delta;
    }
  }

  finishSession() {
    if (!this.sessions.length) return null;

    const now = performance.now();

    if (this.activeSession) {
      this.activeSession.end = now;
      this.activeSession = null;
    }

    const total = Object.values(this.times)
      .reduce((a, b) => a + b, 0);

    if (total <= 0) return null;

    return {
      date: new Date().toISOString().slice(0, 10),
      startedAt: this.sessions[0].start,
      endedAt: now,
      total,
      totalsByActivity: structuredClone(this.times),
      timeline: structuredClone(this.sessions)
    };
  }

  getSnapshot() {
    const total = Object.values(this.times)
      .reduce((a, b) => a + b, 0);

    return {
      times: structuredClone(this.times),
      total,
      sessions: structuredClone(this.sessions)
    };
  }

}
