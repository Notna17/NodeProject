const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

test('основні артефакти лабораторної існують', () => {
  const requiredFiles = [
    'README.md',
    'docs/specs/project/spec.md',
    'docs/specs/labs/lab1-spec.md',
    'docs/specs/labs/lab1-spec-draft.md',
    'docs/audits/lab1-audit.md',
    'docs/adr/README.md',
    'docs/adr/adr-004-sqlite-database.md',
    'docs/adr/adr-005-minimal-frontend.md',
    'standarts/spec-standard.md',
    'standarts/templates/adr-template-madr.md',
    'standarts/templates/lab-spec-template.md',
    'standarts/dod/lab-dod.md',
    'standarts/verification-checklist.md',
    'src/frontend/api-client/README.md',
    'src/frontend/ui/README.md',
    'src/backend/api-server/README.md',
    'src/backend/auth/README.md',
    'src/backend/sqlite/README.md',
    'src/backend/logic/README.md',
  ];

  for (const file of requiredFiles) {
    assert.equal(fs.existsSync(file), true, `Очікується файл: ${file}`);
  }

  const moduleDirectories = [
    'src/frontend/api-client',
    'src/frontend/ui',
    'src/backend/api-server',
    'src/backend/auth',
    'src/backend/sqlite',
    'src/backend/logic',
  ];

  for (const directory of moduleDirectories) {
    assert.deepEqual(
      fs.readdirSync(directory),
      ['README.md'],
      `У ${directory} має бути лише README-заглушка`,
    );
  }
});
