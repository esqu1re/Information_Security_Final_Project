'use strict';

const Statistics = (() => {
  function progress(total, size) {
    return Math.round(total * 100 / size);
  }

  function duration(milliseconds) {
    const tenths = Math.floor(milliseconds / 100);
    const pad = value => String(value).padStart(2, '0');
    return pad(Math.floor(tenths / 600)) + ':' + pad(Math.floor(tenths / 10) % 60)
      + '.' + tenths % 10;
  }

  function createComparison() {
    //для каждого метода запоминаем ластовый результат   даже если следующий запуск был прерван
    const latest = new Map();
    return {
      record(state) {
        if (!['found', 'not_found', 'blocked'].includes(state.status)) return;
        if (state.clip.scenario === 'custom') return;
        latest.set(state.clip.method, Object.freeze({ ...state }));
      },
      read() {
        const runs = ['sequential', 'dictionary'].map(key => latest.get(key)).filter(Boolean);
        //сравнивать число попыток имеет смысл только при одинаковых условиях
        const [a, b] = runs;
        let reason = '';
        if (!b) reason = 'Complete both methods to compare them.';
        else if (a.clip.scenario !== b.clip.scenario) reason = 'Different scenarios. Repeat both with the same example.';
        else if (a.limit !== b.limit) reason = 'Different protection settings. Use the same limit for both.';
        return { runs, reason };
      },
    };
  }

  function spaceSize(alphabet, length) {
    if (!Number.isInteger(alphabet) || alphabet < 1 || alphabet > 94
        || !Number.isInteger(length) || length < 1 || length > 128) {
      throw new RangeError('Enter a whole length from 1 to 128.');
    }
    // для супердлинных строк обычный numberтеряет точность
    return BigInt(alphabet) ** BigInt(length);
  }

  const day = 86400000;
  
  const year = 365.25 * day;
  
  //идём от веков к миллисекундам, чтобы выбрать первую подходящую единицу
  const units = [
    [100 * year, 'century', 'centuries'], [10 * year, 'decade'], [year, 'year'],
    [year / 12, 'month'], [day, 'day'], [3600000, 'hour'], [60000, 'minute'],
    [1000, 'second'], [1, 'millisecond'],
  ];

  function estimatedTime(size) {

    //в общем и целом совпадение приходится на середину списка если все позиции имеют одинаковую вероятность
    const ms = Number(size + 1n) / 2;
    const [scale, unit, plural = unit + 's'] = units.find(([scale]) => ms >= scale);


    const amount = ms / scale;
    
    const text = amount.toLocaleString('en-US', {
      maximumSignificantDigits: 3,
      notation: amount >= 1e6 ? 'scientific' : 'standard',
    });
    return '≈ ' + text + ' ' + (text === '1' ? unit : plural);
  }

  return Object.freeze({ progress, duration, createComparison, spaceSize, estimatedTime });
})();
