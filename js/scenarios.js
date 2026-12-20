'use strict';

const Scenarios = (() => {
  const maxSteps = 100;
  const shortList = Object.freeze([
    'Q2pa9M', 'K7mR2a', 'H5bo3Z', 'pR3xG8', '5Gtq8D',
    'Jk76vY', 'Ac4Z9p', 'L8se4T', 'z6Vn1J', 'D5sx9A',
  ]);
  const longList = Object.freeze([
    'mR8xa2Qs', 'A4mY7zwK', 'Dh79qLMs', 'T2b5aWqZ', 'H8Qv1sDc',
    '8sGe3MtA', '5HxBqA2w', 'dP6x41Jt', 'J4taM9Ly', 'Yt9S4xmQ',
  ]);

  const left = ['Xa4', 'L2y', 'cG7', 't8P', '7jW', 'Ma2', 'Jz9', '2sN', 'eQ6', 'W1b'];
  const right = ['r9C', '4Zp', 'Tk3', 'jP5', '2mQ', 's9N', 'Xc1', 'a3B', '6hT', 'g4L'];
  const six = left.flatMap(prefix => right.map(suffix => prefix + suffix));
  const eight = six.map(frame => 'V' + frame + 'z');
  six[42] = 'K7mR2a';
  eight[99] = 'N4vQ8xLp';

  const clips = [
    { scenario: 'six', method: 'sequential', values: Object.freeze(six), end: 43, result: 'found' },
    { scenario: 'six', method: 'dictionary', values: shortList, end: 2, result: 'found' },
    { scenario: 'eight', method: 'sequential', values: Object.freeze(eight), end: 100, result: 'found' },
    { scenario: 'eight', method: 'dictionary', values: longList, end: 10, result: 'not_found' },
  ].map(Object.freeze);

  function get(scenario, method) {
    const clip = clips.find(item => item.scenario === scenario && item.method === method);
    if (!clip) throw new RangeError('Unknown demonstration');
    return clip;
  }

  function profile(sample) {
    if (typeof sample !== 'string' || !/^[!-~]{1,16}$/.test(sample)) {
      throw new RangeError('Use 1–16 ASCII letters, numbers or symbols without spaces.');
    }

    const categories = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/]
      .map(pattern => pattern.test(sample));
    return { length: sample.length, categories };
  }

  function custom(method, outcome, shape) {
    if (!['sequential', 'dictionary'].includes(method)
        || !['found', 'not_found', 'blocked'].includes(outcome)
        || !Number.isInteger(shape?.length) || shape.length < 1 || shape.length > 16
        || !Array.isArray(shape.categories) || shape.categories.length !== 4
        || !shape.categories.every(flag => typeof flag === 'boolean') || !shape.categories.some(Boolean)) {
      throw new RangeError('Invalid demonstration settings');
    }

    const strips = ['rqtxmkvpbnsydfha', 'QZKTMXRLHSVNPWCB', '3916208475029486', '$!.?@%+#&=~:^*/;']
      .filter((_, index) => shape.categories[index]);
    const order = method === 'dictionary' ? [3, 0, 6, 4, 7, 1, 5, 2] : [0, 1, 2, 3, 4, 5, 6, 7];
    const frames = order.map(offset => Array.from({ length: shape.length }, (_, i) =>
      strips[(offset + i) % strips.length][(offset + i) % 16]).join(''));
    const end = outcome === 'blocked' ? maxSteps : method === 'dictionary' ? 10 : 40;
    const values = Array.from({ length: end }, (_, index) => frames[index % frames.length]);
    return Object.freeze({
      scenario: 'custom', method, values: Object.freeze(values), end, result: outcome,
    });
  }

  return Object.freeze({ get, profile, custom, maxSteps });
})();



