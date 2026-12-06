/** Minimal async test harness — no Jest, no install. */
const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}
async function run() {
  let pass = 0;
  const failures = [];
  for (const t of tests) {
    try {
      await t.fn();
      pass += 1;
      console.log(`  ✓ ${t.name}`);
    } catch (err) {
      failures.push({ name: t.name, err });
      console.log(`  ✗ ${t.name}`);
      console.log(`      ${String(err.message).split("\n")[0]}`);
    }
  }
  console.log(`\n${pass}/${tests.length} passing`);
  if (failures.length) {
    for (const f of failures) console.log(`\n--- ${f.name} ---\n${f.err.stack}`);
    process.exitCode = 1;
  }
}
module.exports = { test, run };
