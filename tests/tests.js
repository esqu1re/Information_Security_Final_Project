'use strict';

const results = document.getElementById('results');
let failures = 0;

function test(name, check) {
  const row = document.createElement('li');
  try {
    check();
    row.className = 'success';
    row.textContent = 'PASS · ' + name;
  } catch (error) {
    failures++;
    row.className = 'failure';
    row.textContent = 'FAIL · ' + name + ' — ' + error.message;
  }
  results.append(row);
  document.getElementById('summary').textContent =
    results.children.length + ' checks, ' + failures + ' failed';
}

function equal(actual, expected) {
  if (actual !== expected) throw new Error('Expected ' + expected + ', got ' + actual);
}

function rejects(action) {
  try {
    action();
  } catch (error) {
    if (error instanceof RangeError) return;
    throw error;
  }
  throw new Error('Expected a RangeError');
}

test('T11 · Fixed values and scenarios', () => {
  for (const [scenario, length] of [['six', 6], ['eight', 8]]) {
    const list = Scenarios.get(scenario, 'dictionary').values;
    const values = Scenarios.get(scenario, 'sequential').values;
    equal(list.length, 10);
    equal(values.length, 100);
    for (const value of [...list, ...values]) {
      equal(value.length, length);
      equal(/[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value), true);
    }
    equal(Object.isFrozen(values) && Object.isFrozen(list), true);
    equal(list.indexOf('K7mR2a'), length === 6 ? 1 : -1);
    equal(list.includes('N4vQ8xLp'), false);
  }
  rejects(() => Scenarios.get('01', 'sequential'));
  rejects(() => Scenarios.get('six', 'custom'));
});

test('T13 · All clips end inside their fixed space', () => {
  equal(Scenarios.maxSteps, 100);
  for (const method of ['sequential', 'dictionary']) {
    for (const scenario of ['six', 'eight']) {
      const clip = Scenarios.get(scenario, method);
      equal(clip.end > 0 && clip.end <= clip.values.length && clip.end <= 100, true);
    }
  }
});

test('T11 / T13 / T17 · Playback cannot run past its endpoint', () => {
  const model = createExperiment();
  model.step();
  equal(model.read().total, 0);
  model.start('eight', 'sequential');
  model.pause();
  model.step();
  equal(model.read().total, 0);
  model.resume();
  for (let i = 0; i < 100; i++) {
    model.step();
    equal(model.read().current, Scenarios.get('eight', 'sequential').values[i]);
  }
  const final = model.read();
  equal(final.status, 'found');
  equal(final.total, 100);
  equal(final.current, 'N4vQ8xLp');
  for (let i = 0; i < 10; i++) model.step();
  model.resume();
  model.stop();
  equal(model.read(), final);
});

//двигаем время вручную, чтобы проверять паузы без реального ожидания
function fixture() {
  let state;
  let pending = null;
  let now = 0;
  const clock = {
    performance: { now: () => now },
    setTimeout(callback) {
      // если предыдущий таймер ещё в ожидании, то второй запускать нельзя
      equal(pending, null);
      pending = callback;
      return callback;
    },
    clearTimeout(callback) {
      equal(callback, pending);
      pending = null;
    },
  };
  return {
    advance(ms) { now += ms; },
    player: createPlayer(snapshot => { state = snapshot; }, clock),
    read: () => state,
    pending: () => pending,
    tick() {
      const callback = pending;
      pending = null;
      callback();
    },
  };
}

test('T04 / T05 / T06 · Pause, resume and stop', () => {
  const { player, tick, read, pending } = fixture();
  player.start('six', 'sequential');
  tick();
  const stale = pending();
  player.pause();
  stale();
  equal(read().total, 1);
  equal(pending(), null);
  player.resume();
  tick();
  equal(read().current, 'Xa44Zp');
  player.pause();
  player.stop();
  player.resume();
  equal(read().status, 'stopped');
  equal(pending(), null);
});

test('T07 / T08 / T17 · One timer, even after restarting', () => {
  const { player, tick, read, pending } = fixture();
  player.start('six', 'sequential');
  const stale = pending();
  player.start('eight', 'sequential');
  equal(pending(), stale);
  player.setSpeed(10);
  player.reset();
  equal(read().status, 'idle');
  equal(read().total, 0);
  player.start('six', 'dictionary');
  // поздний колл из прошлого запуска не должен сдвинуть новый на шаг
  stale();
  equal(read().total, 0);
  tick();
  tick();
  equal(read().status, 'found');
  equal(pending(), null);
});

function play(scenario, method, limit) {
  const f = fixture();
  f.player.start(scenario, method, limit);
  for (let i = 0; i < 100 && f.pending(); i++) f.tick();
  equal(f.pending(), null);
  return f.read();
}

test('T01 · Sequential demonstration', () => {
  const state = play('six', 'sequential');
  equal(state.total, 43);
  equal(state.failed, 42);
  equal(state.current, 'K7mR2a');
  equal(state.status, 'found');
  equal(play('eight', 'sequential').failed, 99);
});

test('T02 · Dictionary match', () => {
  const state = play('six', 'dictionary');
  equal(state.total, 2);
  equal(state.failed, 1);
  equal(state.status, 'found');
});

test('T03 · Dictionary exhausted', () => {
  const state = play('eight', 'dictionary');
  equal(state.total, 10);
  equal(state.failed, 10);
  equal(state.current, 'Yt9S4xmQ');
  equal(state.status, 'not_found');
});

test('T16 · Only active intervals count', () => {
  const { player, read, tick, advance } = fixture();
  player.start('six', 'dictionary');
  advance(150);
  tick();
  advance(50);
  player.pause();
  advance(5000);
  equal(read().elapsed, 200);
  player.resume();
  advance(75);
  player.setSpeed(12);
  advance(25);
  tick();
  advance(1000);
  equal(read().elapsed, 300);
  equal(Statistics.duration(read().elapsed), '00:00.3');
  equal(Statistics.duration(100000), '01:40.0');
  player.reset();
  equal(read().elapsed, 0);
});

test('Progress uses the size of the displayed set', () => {
  equal(Statistics.progress(43, 100), 43);
  equal(Statistics.progress(2, 10), 20);
  equal(Statistics.progress(10, 10), 100);
  equal(Statistics.progress(0, 100), 0);
});

test('T09 · Only failures count toward the limit', () => {
  const blocked = play('six', 'sequential', 3);
  equal(blocked.total, 3);
  equal(blocked.failed, 3);
  equal(blocked.status, 'blocked');
  equal(play('six', 'dictionary', 1).status, 'blocked');
  equal(play('six', 'dictionary', 2).status, 'found');
  equal(play('eight', 'dictionary', 10).status, 'blocked');
  equal(play('eight', 'dictionary', 11).status, 'not_found');
  equal(play('eight', 'sequential', 100).status, 'found');
  for (const limit of [0, 101, 1.1, NaN, '']) rejects(() => play('six', 'sequential', limit));
});

test('T18 · Compatible completed results only', () => {
  const pair = Statistics.createComparison();
  const f = fixture();
  f.player.start('six', 'sequential');
  for (let i = 0; i < 10; i++) f.tick();
  f.player.stop();
  pair.record(f.read());
  equal(pair.read().runs.length, 0);
  pair.record(play('six', 'sequential'));
  pair.record(play('six', 'dictionary'));
  pair.record(f.read());
  equal(pair.read().runs.map(run => run.total).join(','), '43,2');
  equal(pair.read().reason, '');
  pair.record(play('eight', 'dictionary'));
  equal(Boolean(pair.read().reason), true);
  pair.record(play('six', 'dictionary', 3));
  equal(Boolean(pair.read().reason), true);
  pair.record(play('six', 'sequential', 2));
  equal(Boolean(pair.read().reason), true);
  pair.record(play('six', 'sequential', 3));
  equal(pair.read().reason, '');
});

test('T10 / T15 · Exact combinations', () => {
  equal(Statistics.spaceSize(10, 4), 10000n);
  equal(String(Statistics.spaceSize(10, 128)), '1' + '0'.repeat(128));
  equal(Statistics.spaceSize(62, 10), 839299365868340224n);
  for (const alphabet of [10, 26, 52, 62, 94]) {
    equal(Statistics.spaceSize(alphabet, 1), BigInt(alphabet));
  }
});

test('T14 · Reject invalid inputs', () => {
  for (const length of [NaN, '', 0, -1, 1.5, 129, Infinity]) {
    rejects(() => Statistics.spaceSize(10, length));
  }
  for (const invalid of [0, 1.5, 95, NaN]) rejects(() => Statistics.spaceSize(invalid, 4));
  equal(Statistics.spaceSize(36, 8), 2821109907456n);
  equal(Statistics.spaceSize(94, 8), 6095689385410816n);
});

test('T19 · Calculator cannot expand playback', () => {
  const f = fixture();
  f.player.start('eight', 'dictionary');
  f.tick();
  const current = f.read();
  Statistics.spaceSize(94, 128);
  equal(f.read(), current);
  for (let i = 0; i < 9; i++) f.tick();
  equal(f.read().status, 'not_found');
  equal(f.read().total, 10);
  equal(Scenarios.get('six', 'sequential').values.length, 100);
});

test('T06 / T07 · Stop during playback and reset while paused', () => {
  const f = fixture();
  f.player.start('six', 'sequential');
  f.tick();
  const late = f.pending();
  f.player.stop();
  late();
  equal(f.read().status, 'stopped');
  equal(f.read().total, 1);
  f.player.start('eight', 'dictionary');
  f.tick();
  f.player.pause();
  f.player.reset();
  equal(f.read().current, null);
  equal(f.read().failed, 0);
  equal(f.pending(), null);
});

test('T08 / T17 · Terminal states reject queued callbacks and resume', () => {
  for (const [scenario, limit, outcome] of [
    ['six', null, 'found'], ['eight', null, 'not_found'], ['eight', 1, 'blocked'],
  ]) {
    const f = fixture();
    f.player.start(scenario, 'dictionary', limit);
    const oldTick = f.pending();
    for (let i = 0; i < 10 && f.pending(); i++) f.tick();
    const final = f.read();
    equal(final.status, outcome);
    f.player.resume();
    f.player.setSpeed(12);
    oldTick();
    equal(f.read(), final);
    equal(f.pending(), null);
  }
});

test('T13 · No threshold exceeds the transcript or the hard limit', () => {
  for (const method of ['sequential', 'dictionary']) {
    for (const scenario of ['six', 'eight']) {
      for (let limit = 1; limit <= 100; limit++) {
        const run = play(scenario, method, limit);
        equal(run.total <= 100 && run.total <= run.clip.end, true);
        equal(run.failed <= limit, true);
        equal(run.status === 'blocked', limit === run.failed);
      }
    }
  }
});

window.addEventListener('load', () => {
  document.getElementById('offline').textContent = navigator.onLine
    ? 'T12 · Offline mode is not confirmed. Disconnect and reload to test.'
    : 'T12 · The browser reports offline mode.';
  const remote = performance.getEntriesByType('resource')
    .filter(entry => !entry.name.startsWith('file:'));
  document.getElementById('resources').textContent =
    'T20 · Non-file resource entries observed on this page at load: ' + remote.length;
});

test('T21 · Custom input retains only length and categories', () => {
  const shape = Scenarios.profile('xZ8!');
  equal(JSON.stringify(shape), JSON.stringify({ length: 4, categories: [true, true, true, true] }));
  for (const bad of ['', 'two words', 'x'.repeat(17), 'ё', 'a\n']) {
    rejects(() => Scenarios.profile(bad));
  }
  for (const width of [1, 6, 8, 16]) {
    const clip = Scenarios.custom('dictionary', 'found', Scenarios.profile('a'.repeat(width)));
    equal(clip.values.every(frame => frame.length === width && /^[a-z]+$/.test(frame)), true);
  }
});

test('T22 · Scripted outcomes, limits and comparison isolation', () => {
  const shape = Scenarios.profile('9sT!u');
  const pair = Statistics.createComparison();
  pair.record(play('six', 'sequential'));
  pair.record(play('six', 'dictionary'));
  for (const method of ['dictionary', 'sequential']) {
    for (const outcome of ['blocked', 'found', 'not_found']) {
      for (const limit of [1, 3, 100]) {
        const f = fixture();
        f.player.start('custom', method, limit, { shape, outcome });
        for (let i = 0; i < 100 && f.pending(); i++) f.tick();
        equal(f.pending(), null);
        const final = f.read();
        equal(final.status, outcome);
        equal(final.total, outcome === 'blocked' ? limit : method === 'dictionary' ? 10 : 40);
        equal(final.failed, final.total - (outcome === 'found' ? 1 : 0));
        equal(final.limit, outcome === 'blocked' ? limit : null);
        pair.record(final);
        equal(pair.read().runs.map(run => run.total).join(','), '43,2');
      }
    }
  }
  rejects(() => createExperiment().start('custom', 'dictionary', null, { shape, outcome: 'blocked' }));
});

// проверка перехода от одной единицы времени к другой
test('T23 · Educational average and time units', () => {
  for (const [size, label] of [
    [10n, '5.5 milliseconds'], [10000n, '5 seconds'], [119999n, '1 minute'],
    [7199999n, '1 hour'], [172799999n, '1 day'], [5259599999n, '1 month'],
    [63115199999n, '1 year'], [631151999999n, '1 decade'],
    [6311519999999n, '1 century'], [12623039999999n, '2 centuries'],
  ]) equal(Statistics.estimatedTime(size), '≈ ' + label);
});

test('T24 · Time is finite at maximum length and the count stays exact', () => {
  const size = Statistics.spaceSize(94, 128);
  const time = Statistics.estimatedTime(size);
  equal(/^≈ [0-9.]+E[0-9]+ centuries$/.test(time), true);
  equal(size, 94n ** 128n);
});
