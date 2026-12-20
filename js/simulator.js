'use strict';

function createExperiment() {
  let state;

  function reset() {
    state = Object.freeze({ status: 'idle', clip: null, total: 0, failed: 0, current: null });
  }

  function update(changes) {
    state = Object.freeze({ ...state, ...changes });
  }

  function active() {
    return state.status === 'running' || state.status === 'paused';
  }

  function start(scenario, method, limit = null, demo) {
    if (active()) return;
    if (limit !== null && (!Number.isInteger(limit) || limit < 1 || limit > Scenarios.maxSteps)) {
      throw new RangeError('Invalid attempt limit');
    }
    const clip = scenario === 'custom'
      ? Scenarios.custom(method, demo?.outcome, demo?.shape)
      : Scenarios.get(scenario, method);
    if (scenario === 'custom') {
      if (clip.result === 'blocked' && limit === null) throw new RangeError('Choose a limit');
      if (clip.result !== 'blocked') limit = null;
    }
    reset();
    update({ status: 'running', clip, limit });
  }

  function step() {
    if (state.status !== 'running') return;
    const { clip, total } = state;
    const bound = Math.min(clip.values.length, Scenarios.maxSteps);
    if (total >= bound) {
      update({ status: 'not_found' });
      return;
    }

    const count = total + 1;
    const outcome = count === clip.end ? clip.result : 'running';
    const failed = state.failed + (outcome === 'found' ? 0 : 1);
    const blocked = outcome !== 'found' && state.limit !== null && failed >= state.limit;
    update({
      total: count,
      failed,
      current: clip.values[total],
      status: blocked ? 'blocked' : outcome,
    });

    
  }

  reset();
  return {
    read: () => state,
    active, start, step, reset,
    pause() { if (state.status === 'running') update({ status: 'paused' }); },
    resume() { if (state.status === 'paused') update({ status: 'running' }); },
    stop() { if (active()) update({ status: 'stopped' }); },
  };

}




function createPlayer(render, clock = window) {
  const model = createExperiment();
  let speed = 5;
  let timer = null;
  let generation = 0;
  let elapsed = 0;
  let runningSince = null;


  function refresh() {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
    const ticket = ++generation;
    const snapshot = model.read();
    const now = clock.performance.now();
    if (runningSince !== null) elapsed += now - runningSince;
    runningSince = snapshot.status === 'running' ? now : null;
    if (snapshot.status === 'idle') elapsed = 0;
    if (snapshot.status === 'running') {
      timer = clock.setTimeout(() => {
        if (ticket !== generation) return;
        timer = null;
        model.step();
        refresh();
      }, 1000 / speed);
    }
    render({ ...snapshot, elapsed });
  }

  return {
    start(scenario, method, limit, demo) {
      if (model.active()) return;
      model.start(scenario, method, limit, demo);
      elapsed = 0;
      refresh();
    },
    pause() {
      if (model.read().status !== 'running') return;
      model.pause();
      refresh();
    },
    resume() {
      if (model.read().status !== 'paused') return;
      model.resume();
      refresh();
    },
    stop() {
      if (!model.active()) return;
      model.stop();
      refresh();
    },
    reset() {
      model.reset();
      refresh();
    },
    setSpeed(value) {
      if (!Number.isInteger(value) || value < 1 || value > 20) throw new RangeError('Invalid speed');
      speed = value;
      if (model.read().status === 'running') refresh();
    },
  };
}
