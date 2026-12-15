const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

test('основні артефакти лабораторної існують', () => {
  const requiredFiles = [
    '.env.example',
    '.nvmrc',
    'README.md',
    'docs/specs/project/spec.md',
    'docs/specs/labs/lab2-spec.md',
    'docs/specs/labs/lab1-spec.md',
    'docs/specs/labs/lab1-spec-draft.md',
    'docs/audits/lab1-audit.md',
    'docs/audits/lab2-audit.md',
    'docs/audits/lab3-audit.md',
    'docs/specs/labs/lab3-spec.md',
    'docs/tests/01-mutation-report.md',
    'docs/tests/02-mutation-report.md',
    'docs/adr/README.md',
    'docs/adr/adr-004-sqlite-database.md',
    'docs/adr/adr-005-minimal-frontend.md',
    'standarts/spec-standard.md',
    'standarts/templates/adr-template-madr.md',
    'standarts/templates/lab-spec-template.md',
    'standarts/dod/lab-dod.md',
    'standarts/verification-checklist.md',
    'src/frontend/api-client/README.md',
    'src/frontend/api-client/client.js',
    'src/frontend/ui/README.md',
    'src/frontend/ui/index.html',
    'src/frontend/ui/app.js',
    'src/frontend/ui/styles.css',
    'src/backend/api-server/README.md',
    'src/backend/api-server/index.ts',
    'src/backend/auth/README.md',
    'src/backend/auth/index.ts',
    'src/backend/sqlite/README.md',
    'src/backend/sqlite/index.ts',
    'src/backend/logic/README.md',
    'src/backend/logic/index.ts',
    'stryker.conf.json',
    'test/auth.test.js',
    'test/logic.test.js',
    'test/sqlite.test.js',
    'test/api-e2e.test.js',
  ];

  for (const file of requiredFiles) {
    assert.equal(fs.existsSync(file), true, `Очікується файл: ${file}`);
  }
});
