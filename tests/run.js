const fs = require('fs');
const path = require('path');

const tests = [];
let suiteStack = [];

function currentSuiteName() {
  return suiteStack.join(' > ');
}

global.suite = function suite(name, fn) {
  suiteStack.push(name);
  try {
    fn();
  } finally {
    suiteStack.pop();
  }
};

global.test = function test(name, fn) {
  const fullName = currentSuiteName();
  tests.push({
    name: fullName ? `${fullName} > ${name}` : name,
    fn
  });
};

function isObject(val) {
  return val && typeof val === 'object';
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((val, idx) => deepEqual(val, b[idx]));
  }
  if (isObject(a) && isObject(b)) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) => deepEqual(a[key], b[key]));
  }
  return false;
}

global.expect = function expect(actual) {
  return {
    toEqual(expected) {
      if (!deepEqual(actual, expected)) {
        throw new Error(`Expected ${JSON.stringify(actual)} to deep-equal ${JSON.stringify(expected)}`);
      }
    },
    toBe(expected) {
      if (actual !== expected) {
        throw new Error(`Expected ${actual} to be ${expected}`);
      }
    },
    toBeTruthy() {
      if (!actual) throw new Error(`Expected value to be truthy, got ${actual}`);
    },
    toBeFalsy() {
      if (actual) throw new Error(`Expected value to be falsy, got ${actual}`);
    }
  };
};

global.assert = function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
};

const specs = fs.readdirSync(__dirname)
  .filter((file) => file.endsWith('.spec.js'))
  .map((file) => path.join(__dirname, file));

specs.forEach((spec) => {
  require(spec);
});

async function run() {
  let failures = 0;
  for (const { name, fn } of tests) {
    try {
      await fn();
      console.log(`PASS: ${name}`);
    } catch (err) {
      failures += 1;
      console.log(`FAIL: ${name}`);
      console.log(`  ${err.message}`);
    }
  }

  if (failures) {
    process.exitCode = 1;
  }
}

run();
