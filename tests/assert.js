export function createTestSuite(suiteName) {
  const cases = [];

  function test(name, fn) {
    cases.push({ name, fn });
  }

  async function run() {
    const results = [];
    for (const c of cases) {
      try {
        await c.fn();
        results.push({ suite: suiteName, name: c.name, passed: true, error: null });
      } catch (err) {
        results.push({
          suite: suiteName,
          name: c.name,
          passed: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
    return results;
  }

  return { test, run };
}

export function assert(cond, message = 'Assertion failed') {
  if (!cond) throw new Error(message);
}

export function assertEqual(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`${message ? message + ': ' : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}
