import { ACTIVITIES } from './config.js';

export class UIController {
  constructor(engine) {
    this.engine = engine;

    this.cardsContainer = document.getElementById('activityCards');
    this.timelineBar = document.getElementById('timelineBar');
    this.productivityBar = document.getElementById('productivityBar');
    this.historyList = document.getElementById('historyList');


    this.cardMap = {};
    this.timelineSegments = [];

    this.tooltip = document.createElement('div');
    this.tooltip.className = 'timeline-tooltip';
    this.activeTooltipSegment = null;

    document.addEventListener('mousedown', (e) => {
      if (!this.tooltip.contains(e.target)) {
        this._hideTooltip();
        this.activeTooltipSegment = null;
      }
    });

    document.body.appendChild(this.tooltip);

    this._renderCards();
  }

  _renderCards() {
    ACTIVITIES.forEach(activity => {
      const card = document.createElement('div');
      card.className = 'card';
      card.style.background = activity.color;

      card.innerHTML = `
                <h3>${activity.label}</h3>
                <div class="timer">00:00:00</div>
                <div class="percent">0%</div>
            `;

      card.addEventListener('click', () => {
        this.engine.setActive(activity.id);
        this._setActiveCard(activity.id);
      });

      this.cardMap[activity.id] = card;
      this.cardsContainer.appendChild(card);
    });
  }

  _setActiveCard(activeId) {
    Object.entries(this.cardMap).forEach(([id, card]) => {
      card.classList.toggle('active', id === activeId);
    });
  }

  update(snapshot) {
    this._updateCards(snapshot);
    this._updateTimeline(snapshot);
    this._updateProductivityBar(snapshot);
  }

  _updateTimeline({ sessions, total }) {
    this.timelineBar.innerHTML = '';

    sessions.forEach(session => {
      const activity = ACTIVITIES.find(a => a.id === session.activityId);

      const end = session.end ?? performance.now();
      const duration = (end - session.start) / 1000;

      if (duration <= 0 || total <= 0) return;

      const percent = (duration / total) * 100;

      const seg = document.createElement('div');
      seg.className = 'bar-segment';
      seg.style.background = activity.color;
      seg.style.width = `${percent}%`;

      seg.addEventListener('mousedown', (e) => {
        e.stopPropagation();

        if (this.activeTooltipSegment === seg) {
          this._hideTooltip();
          this.activeTooltipSegment = null;
          return;
        }

        this.activeTooltipSegment = seg;
        this._showTooltip(e, activity, session, duration);
      });


      this.timelineBar.appendChild(seg);
    });
  }


  _updateProductivityBar({ times }) {
    this.productivityBar.innerHTML = '';

    const productiveActivities = ACTIVITIES.filter(a => a.isProductive);
    const productiveTotal = productiveActivities
      .reduce((sum, a) => sum + times[a.id], 0);

    productiveActivities.forEach(activity => {
      const percent = productiveTotal
        ? (times[activity.id] / productiveTotal) * 100
        : 0;

      const seg = document.createElement('div');
      seg.className = 'bar-segment-productivity';
      seg.style.background = activity.color;
      seg.style.width = `${percent}%`;
      seg.dataset.tooltip =
        `${activity.label} – ${percent.toFixed(1)}%`;

      this.productivityBar.appendChild(seg);
    });
  }

  _updateCards({ times, total }) {
    ACTIVITIES.forEach(activity => {
      const seconds = times[activity.id];
      const percent = total ? (seconds / total) * 100 : 0;

      const card = this.cardMap[activity.id];
      card.querySelector('.timer').textContent =
        this._formatTime(seconds);
      card.querySelector('.percent').textContent =
        `${percent.toFixed(0)}%`;
    });
  }

  _formatTime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
  }

  _showTooltip(event, activity, session, duration) {
    const start = new Date(session.start);
    const end = new Date(session.end ?? performance.now());

    this.tooltip.innerHTML = `
    <div class="tooltip-title">${activity.label}</div>
    <div class="tooltip-time">${this._formatTime(duration)}</div>
    <div class="tooltip-range">
      <span>${start.toLocaleTimeString()}</span>
      <span>${end.toLocaleTimeString()}</span>
    </div>
  `;

    this.tooltip.classList.add('visible');
    this._moveTooltip(event);
  }

  _moveTooltip(event) {
    this.tooltip.style.left = `${event.clientX}px`;
    this.tooltip.style.top = `${event.clientY - 12}px`;
  }

  _hideTooltip() {
    this.tooltip.classList.remove('visible');
  }

  renderHistory(days) {
    if (!this.historyList) return;

    this.historyList.innerHTML = '';

    const grouped = {};

    days.forEach(day => {
      const [year, month] = day.date.split('-');
      grouped[year] ??= {};
      grouped[year][month] ??= [];
      grouped[year][month].push(day);
    });

    Object.entries(grouped).forEach(([year, months]) => {
      this._renderYear(year, months);
    });
  }

  _renderYear(year, months) {
    const yearEl = document.createElement('div');
    yearEl.className = 'history-year';

    yearEl.innerHTML = `
    <div class="history-toggle" data-toggle>
      <strong>${year}</strong>
    </div>
    <div class="history-content"></div>
  `;

    const content = yearEl.querySelector('.history-content');

    Object.entries(months).forEach(([month, days]) => {
      content.appendChild(this._renderMonth(month, days));
    });

    this._bindToggle(yearEl);
    this.historyList.appendChild(yearEl);
  }

  _renderMonth(month, days) {
    const monthEl = document.createElement('div');
    monthEl.className = 'history-month';

    const monthName = new Date(2026, month - 1).toLocaleString('pt-BR', {
      month: 'long'
    });

    // add hidden ou tirar
    monthEl.innerHTML = `
    <div class="history-toggle" data-toggle>
      ${monthName}
    </div>
    <div class="history-content"></div>
  `;

    const content = monthEl.querySelector('.history-content');

    days.forEach(day => {
      content.appendChild(this._renderDay(day));
    });

    this._bindToggle(monthEl);
    return monthEl;
  }

  _renderDay(day) {
    const dayEl = document.createElement('div');
    dayEl.className = 'history-day';

    dayEl.innerHTML = `
    <div class="history-toggle" data-toggle>
      <span>${this._formatDateBR(day.date)}</span>
      <span>${this._formatTime(day.total)}</span>
    </div>

    <div class="history-content hidden">
      ${day.sessions.map((s, i) =>
      this._renderSession(s, i, day.date)
    ).join('')}
    </div>
  `;

    this._bindToggle(dayEl);
    return dayEl;
  }

  _renderSession(session, index, dayKey) {
    if (!session || !session.totals) return '';

    const entries = Object.entries(session.totals)
      .filter(([, sec]) => sec > 0)
      .sort((a, b) => b[1] - a[1]);

    const total = entries.reduce((s, [, v]) => s + v, 0);

    return `
    <div class="history-session" data-day="${dayKey}" data-session-id="${session.id}">
      <div class="session-title">
      <button class="session-delete" title="Excluir sessão">✕</button>
        Sessão ${index + 1} • ${this._formatTime(total)}
      </div>

      <div class="session-activities">
        ${entries.map(([id, sec]) => {
      const activity = ACTIVITIES.find(a => a.id === id);
      const percent = (sec / total) * 100;

      return `
            <div class="session-activity" style="background:${activity.color}">
              <span class="dot" style="background:${activity.color}"></span>
              <span>${activity.label}</span>
              <span class="muted">
                ${this._formatTime(sec)} (${percent.toFixed(0)}%)
              </span>
            </div>
          `;
    }).join('')}
      </div>
    </div>
  `;
  }

  _bindToggle(container) {
    const toggle = container.querySelector('[data-toggle]');
    const content = container.querySelector('.history-content');

    if (!toggle || !content) return;

    toggle.addEventListener('click', () => {
      content.classList.toggle('hidden');
    });
  }

  _formatDateBR(dateStr) {
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  }
}