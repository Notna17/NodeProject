const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

test('основні артефакти лабораторної існують', () => {
  const requiredFiles = [
    'README.md',
    'docs/specs/spec.md',
    'docs/specs/lab1-spec.md',
    'docs/specs/audit.md',
    'standarts/spec-standard.md',
    'standarts/adr-template-madr.md',
    'standarts/dod.md',
    'standarts/verification-checklist.md',
    'standarts/lab-spec-template.md',
  ];

  for (const file of requiredFiles) {
    assert.equal(fs.existsSync(file), true, `Очікується файл: ${file}`);
  }
});
