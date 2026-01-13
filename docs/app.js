import { ACTIVITIES } from './config.js';
import { TimerEngine } from './timerEngine.js';
import { UIController } from './UIcontroller.js';

const engine = new TimerEngine(ACTIVITIES.map(a => a.id));
const ui = new UIController(engine);

function loop(now) {
  engine.tick(now);
  ui.update(engine.getSnapshot());
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
