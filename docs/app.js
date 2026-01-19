import { ACTIVITIES } from './config.js';
import { TimerEngine } from './timerEngine.js';
import { UIController } from './UIcontroller.js';
import { HistoryService } from './historyService.js';

const engine = new TimerEngine(ACTIVITIES.map(a => a.id));
const ui = new UIController(engine);

function loop(now) {
  engine.tick(now);
  ui.update(engine.getSnapshot?.() || engine);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

document.getElementById('saveSessionBtn').addEventListener('click', () => {
  const session = engine.finishSession();
  if (!session || session.duration <= 0) {
    alert('Sessão vazia.');
    return;
  }

  const snapshot = engine.getSnapshot();

  HistoryService.saveSession({
    id: crypto.randomUUID(),
    date: HistoryService.getTodayKey(),
    totals: { ...snapshot.times },
    ...session
  });

  engine.resetSession();
  ui.renderHistory(HistoryService.getDays());
});

document.getElementById('clearHistoryBtn').addEventListener('click', () => {
  const ok = confirm(
    'Isso apagará TODO o histórico. Essa ação não pode ser desfeita.\n\nContinuar?'
  );

  if (!ok) return;

  HistoryService.clearAll();
  location.reload();
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.session-delete');
  if (!btn) return;

  const sessionEl = btn.closest('.history-session');
  const day = sessionEl.dataset.day;
  const sessionId = sessionEl.dataset.sessionId;

  if (!confirm('Excluir esta sessão?')) return;

  HistoryService.deleteSession(day, sessionId);

  // animação simples
  sessionEl.style.opacity = '0';
  sessionEl.style.transform = 'translateX(10px)';

  setTimeout(() => {
    ui.renderHistory(HistoryService.getDays());
  }, 200);
});



ui.renderHistory(HistoryService.getDays());
