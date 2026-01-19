const STORAGE_KEY = 'timeTracker.history';

export class HistoryService {

  static _load() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};

    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  static _save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  static getTodayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  static saveSession({ start, end, totals }) {
    if (!totals || typeof totals !== 'object') {
      throw new Error('saveSession requires a totals object');
    }
    const history = this._load();
    const date = this.getTodayKey();

    const total = Object.values(totals)
      .reduce((a, b) => a + b, 0);

    if (total === 0) return; // proteção

    const session = {
      id: crypto.randomUUID(),
      start,
      end,
      total,
      totals
    };

    if (!history[date]) {
      history[date] = {
        date,
        sessions: [],
        total: 0
      };
    }

    history[date].sessions.push(session);

    history[date].total = history[date].sessions
      .reduce((sum, s) => sum + s.total, 0);

    this._save(history);
  }


  static getDays() {
    const history = this._load();

    return Object.values(history)
      .map(day => ({
        date: day.date,
        total: day.total,
        sessions: Array.isArray(day.sessions) ? day.sessions : []
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  static deleteSession(dayKey, sessionId) {
    const data = this._load();

    if (!data[dayKey]) return;

    data[dayKey].sessions = data[dayKey].sessions.filter(
      s => s.id !== sessionId
    );

    if (data[dayKey].sessions.length === 0) {
      delete data[dayKey];
    }
    else {
      day.total = day.sessions.reduce(
        (sum, s) => sum + s.total,
        0
      );
    }

    this._save(data);
  }

  static deleteDay(dayKey) {
    const data = this._load();
    delete data[dayKey];
    this._save(data);
  }

  static clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }
}
