import { ACTIVITIES } from './config.js';

export class UIController {
  constructor(engine) {
    this.engine = engine;

    this.cardsContainer = document.getElementById('activityCards');
    this.timelineBar = document.getElementById('timelineBar');
    this.productivityBar = document.getElementById('productivityBar');

    this.cardMap = {};
    this.timelineSegments = [];

    this.tooltip = document.createElement('div');
    this.tooltip.className = 'timeline-tooltip';

    // this.timelineBar.addEventListener('mouseleave', () => {
    //   this._hideTooltip();
    // });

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

}