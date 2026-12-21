'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const scenario = byId('scenario');
  const method = byId('method');
  const protect = byId('protect');
  const limit = byId('limit');
  const speed = byId('speed');
  const sample = byId('sample');
  const outcome = byId('outcome');
  const isCustom = () => scenario.value === 'custom';
  const labels = {
    idle: 'Idle', running: 'Running', paused: 'Paused', stopped: 'Stopped',
    found: 'Found', not_found: 'No match', blocked: 'Blocked',
  };

  const grid = byId('grid');

  function renderFrames(state) {
    const clip = state.clip || (isCustom() ? null : Scenarios.get(scenario.value, method.value));
    const width = clip ? clip.values[0].length : Math.min(16, sample.value.length);
    const value = state.current || '·'.repeat(width);
    grid.hidden = !width;
    byId('attemptLabel').textContent = !width ? 'Enter a fictional example to begin'
      : isCustom() ? 'Simulated frame' : 'Current attempt';
    //пока длина та же, меняем только символы в  ячейках
    if (grid.childElementCount !== value.length) {
      grid.replaceChildren(...Array.from(value, () => document.createElement('span')));
    }
    grid.dataset.state = state.status;
    Array.from(grid.children).forEach((cell, index) => {
      if (cell.textContent !== value[index]) cell.textContent = value[index];
    });
    byId('current').textContent = state.current ?? 'Waiting for playback';
    const size = clip ? clip.values.length : 0;
    const percent = size ? Statistics.progress(state.total, size) : 0;
    byId('total').textContent = state.total;
    byId('failed').textContent = state.failed;
    byId('space').textContent = size || '—';
    byId('elapsed').textContent = Statistics.duration(state.elapsed);
    byId('progress').value = percent;
    byId('fraction').textContent = !size ? 'Ready' : state.total + ' / ' + size + ' (' + percent + '%)';
  }

  function describe(state) {
    if (state.status === 'stopped') return 'Stopped early. Completed results are unchanged.';
    if (isCustom()) {
      if (state.status === 'idle') return 'Choose a result for this fictional example.';
      if (state.status === 'found') return 'Simulated Match · The final frame illustrates your selected result.';
      if (state.status === 'not_found') return 'Simulated No Match · Playback completed as selected.';
      if (state.status === 'blocked') return 'Simulated Blocked · Reached the selected limit of ' + state.failed + '.';
      return 'Simulated playback · Frames are illustrative only.';
    }
    if (state.status === 'blocked') {
      return 'Blocked after ' + state.failed + (state.failed === 1 ? ' failure.' : ' failures.')
        + ' The example limit stopped playback. MFA adds a separate check.';
    }
    if (state.status === 'not_found') {
      return 'No match found in the demonstration dictionary. A different list could still contain this example.';
    }
    if (state.status === 'found') {
      const lesson = state.clip.method === 'dictionary'
        ? 'Predictable choices can appear early in a short list.'
        : 'This is a short, scripted example.';
      return 'Match found on step ' + state.total + ' of ' + state.clip.values.length + '. ' + lesson;
    }
    if (state.status === 'idle') {
      return method.value === 'dictionary' ? 'Ten fixed examples, shown in list order.'
        : 'Choose a scenario and press Start.';
    }
    return labels[state.status];
  }

  const rows = byId('rows');
  function renderLog(state) {
    if (state.total === 0) rows.replaceChildren();
    byId('empty').hidden = state.total > 0;
    //пауза тоже обновляет экран, но новой попытки в журнале по идее быть не должно
    if (state.total === rows.childElementCount) return;

    const row = rows.insertRow();
    row.insertCell().textContent = state.total;
    row.insertCell().textContent = isCustom() ? 'Synthetic frame' : state.current;
    const outcome = document.createElement('span');
    const match = state.status === 'found';
    outcome.className = match ? 'success' : 'failure';
    outcome.textContent = match ? 'Match' : 'Failed';
    row.insertCell().append(outcome);
    row.insertCell().textContent = Statistics.duration(state.elapsed);
    const scroller = rows.closest('.scroll');
    if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= row.offsetHeight + 2) {
      scroller.scrollTop = scroller.scrollHeight;
    }
  }

  const comparison = Statistics.createComparison();
  const methodName = clip => clip.method === 'dictionary' ? 'Dictionary' : 'Brute-force';

  function renderComparison(state) {
    const stopped = byId('stopped');
    stopped.hidden = state.status !== 'stopped';
    if (!stopped.hidden) {
      stopped.textContent = methodName(state.clip) + ' stopped after ' + state.total
        + ' steps. Completed results are unchanged.';
    }
    comparison.record(state);
    const { runs, reason } = comparison.read();
    byId('comparisonTable').hidden = !runs.length;
    byId('comparisonNote').textContent = reason ||
      'Same PIN and protection settings. Bars show attempts on a shared 100-step scale. Elapsed time depends on playback speed.';
    byId('runs').replaceChildren();
    for (const run of runs) {
      const row = byId('runs').insertRow();
      for (const item of [methodName(run.clip), run.clip.scenario === 'six' ? '6 characters' : '8 characters', run.limit ?? 'Off', run.clip.values.length]) {
        row.insertCell().textContent = item;
      }
      const attempts = row.insertCell();
      attempts.textContent = run.total;
      if (!reason) {
        const bar = document.createElement('progress');
        bar.max = Scenarios.maxSteps;
        bar.value = run.total;
        bar.setAttribute('aria-label', methodName(run.clip) + ' steps out of 100');
        attempts.append(bar);
      }
      row.insertCell().textContent = run.failed;
      const result = document.createElement('span');
      row.insertCell().append(result);
      result.textContent = labels[run.status];
      result.className = run.status === 'found' ? 'success' : 'failure';
      row.insertCell().textContent = Statistics.duration(run.elapsed);
    }
  }

  function render(state) {
    if (!['running', 'paused'].includes(state.status)) renderComparison(state);
    else byId('stopped').hidden = true;
    renderLog(state);
    renderFrames(state);
    const paused = state.status === 'paused';
    const active = state.status === 'running' || paused;
    byId('custom').hidden = !isCustom();
    byId('customNote').hidden = !isCustom();
    sample.disabled = outcome.disabled = active || !isCustom();
    if (isCustom()) protect.checked = outcome.value === 'blocked';
    scenario.disabled = method.disabled = active;
    protect.disabled = active || isCustom();
    limit.disabled = active || !protect.checked;
    byId('decrease').disabled = limit.disabled || limit.valueAsNumber <= 1;
    byId('increase').disabled = limit.disabled || limit.valueAsNumber >= 100;
    byId('start').disabled = active;
    byId('stop').disabled = !active;
    byId('pause').disabled = !active;
    byId('pause').hidden = paused;
    byId('resume').hidden = !paused;
    byId('reset').disabled = state.status === 'idle' && !sample.value;
    const status = byId('status');
    const title = isCustom() && ['found', 'not_found', 'blocked'].includes(state.status)
      ? 'Simulated ' + outcome.selectedOptions[0].textContent : labels[state.status];
    if (status.textContent !== title) status.textContent = title;
    byId('status').dataset.state = state.status;
    const result = byId('result');
    const description = describe(state);
    if (result.textContent !== description) result.textContent = description;
  }

  const player = createPlayer(render);
  byId('start').addEventListener('click', () => {
    if (protect.checked && !limit.reportValidity()) return;
    let demo;
    if (isCustom()) {
      try {
        //для анимации берём только длину и типы символов, саму строку дальше не передаём
        demo = { shape: Scenarios.profile(sample.value), outcome: outcome.value };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        sample.setCustomValidity(error.message);
        sample.reportValidity();
        return;
      }
      sample.value = '';
    }
    player.start(scenario.value, method.value, protect.checked ? limit.valueAsNumber : null, demo);
  });
  protect.addEventListener('change', player.reset);
  limit.addEventListener('input', player.reset);
  for (const action of ['increase', 'decrease']) {
    byId(action).addEventListener('click', () => {
      if (action === 'increase') limit.stepUp();
      else limit.stepDown();
      player.reset();
    });
  }
  const links = document.querySelectorAll('nav a');
  function markSection() {
    const current = location.hash || '#simulator';
    for (const link of links) {
      if (link.hash === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('hashchange', markSection);
  markSection();
  for (const action of ['pause', 'resume', 'stop', 'reset']) {
    byId(action).addEventListener('click', () => {
      if (action === 'reset') clearSample();
      player[action]();
      if (action === 'pause') byId('resume').focus({ preventScroll: true });
      if (action === 'resume') byId('pause').focus({ preventScroll: true });
    });
  }
  speed.addEventListener('input', () => {
    byId('rate').textContent = speed.value + ' steps/s';
    player.setSpeed(speed.valueAsNumber);
  });
  function clearSample() {
    sample.value = '';
    sample.setCustomValidity('');
  }

  // у каждого примера отдельный лимит, при возврате восстанавливаем дефолтные настройки
  let builtInProtection = { enabled: false, value: '3' };
  let customLimit = '3';
  let previousCustom = false;
  scenario.addEventListener('change', () => {
    clearSample();
    if (isCustom()) {
      builtInProtection = { enabled: protect.checked, value: limit.value };
      limit.value = customLimit;
    } else if (previousCustom) {
      customLimit = limit.value;
      protect.checked = builtInProtection.enabled;
      limit.value = builtInProtection.value;
    }
    previousCustom = isCustom();
    player.reset();
  });
  outcome.addEventListener('change', player.reset);
  sample.addEventListener('input', () => {
    sample.setCustomValidity('');
    player.reset();
  });
  window.addEventListener('pagehide', clearSample);
  method.addEventListener('change', player.reset);
  function calculate() {
    const alphabet = Array.from(document.querySelectorAll('#sets :checked'))
      .reduce((sum, box) => sum + Number(box.value), 0);
    byId('alphabet').textContent = alphabet;
    const length = byId('length').valueAsNumber;
    const output = byId('combinations');
    const estimate = byId('estimate');
    const time = byId('timeValue');
    const lengthField = byId('length');
    lengthField.setAttribute('aria-invalid', String(!lengthField.validity.valid));
    if (!alphabet || !lengthField.validity.valid) {
      output.textContent = !alphabet ? 'Select at least one character set'
        : 'Enter a whole length from 1 to 128.';
      time.textContent = '';
      estimate.hidden = true;
      return;
    }
    const size = Statistics.spaceSize(alphabet, length);
    output.textContent = size.toLocaleString('en-US') + ' combinations';
    time.textContent = Statistics.estimatedTime(size);
    estimate.hidden = false;
  }

  byId('sets').addEventListener('change', calculate);
  byId('length').addEventListener('input', calculate);
  calculate();
  player.reset();
})();
