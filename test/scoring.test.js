const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreResume } = require('../services/scoring');

test('a strongly aligned resume outranks a weak resume', () => {
  const jd = 'React Node.js MongoDB developer with 3 years experience and a bachelor degree';
  const strong = scoreResume('Asha Patel bachelor degree React Node.js MongoDB developer with 4 years experience', jd);
  const weak = scoreResume('Sam Lee graphic designer with Photoshop and 1 year experience', jd);
  assert.ok(strong.score > weak.score);
  assert.deepEqual(strong.missingSkills, []);
});

test('scores remain within the 0 to 100 range', () => {
  const result = scoreResume('React developer with 20 years experience and PhD', 'React developer with 2 years experience');
  assert.ok(result.score >= 0 && result.score <= 100);
});
