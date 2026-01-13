export class TimerEngine {
  constructor(activityIds) {
    this.times = {};
    this.sessions = [];
    this.activeId = null;
    this.activeSession = null;
    this.lastTick = performance.now();

    activityIds.forEach(id => {
      this.times[id] = 0;
    });
  }

  setActive(activityId) {
    if (this.activeSession) {
      this.activeSession.end = performance.now();
    }

    this.activeId = activityId;

    this.activeSession = {
      activityId,
      start: performance.now(),
      end: null
    };

    this.sessions.push(this.activeSession);
  }

  tick(now) {
    const delta = (now - this.lastTick) / 1000;
    this.lastTick = now;

    if (this.activeId) {
      this.times[this.activeId] += delta;
    }
  }

  getSnapshot() {
    const total = Object.values(this.times).reduce((a, b) => a + b, 0);

    return {
      times: { ...this.times },
      total,
      sessions: [...this.sessions]
    };
  }
}
