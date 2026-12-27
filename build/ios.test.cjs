const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')
const { createRequire } = require('node:module')
const { LocalIOSContext, publishIPA } = require('./ios-development.cjs')
const plugin = createRequire(require.resolve('eas-cli-local-build-plugin'))
const { BuildPhase } = plugin('@expo/eas-build-job')
const { createLogger } = plugin('./logger')

test('exports replace only the current IPA and a failed export leaves it intact', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'plaat-export-'))
  t.after(() => fs.rm(dir, { recursive: true, force: true }))
  const source = path.join(dir, 'export.ipa')
  const output = path.join(dir, 'out')
  for (const version of ['first', 'current']) {
    await fs.writeFile(source, version)
    await publishIPA(source, output)
  }
  await assert.rejects(publishIPA(source, output), { code: 'ENOENT' })
  assert.deepEqual(await fs.readdir(output), ['plaatfm.ipa'])
  assert.equal(await fs.readFile(path.join(output, 'plaatfm.ipa'), 'utf8'), 'current')
})

test('an interrupted local build keeps compiler outputs across Expo project cleanup', async t => {
  const workingdir = await fs.mkdtemp(path.join(os.tmpdir(), 'plaat-ios-'))
  t.after(() => fs.rm(workingdir, { recursive: true, force: true }))
  const ctx = new LocalIOSContext({ platform: 'ios' }, {
    workingdir, logger: createLogger(), env: { __API_SERVER_URL: 'https://localhost/' },
  })
  await fs.mkdir(ctx.buildEnvsDirectory)
  await fs.mkdir(ctx.buildLogsDirectory)
  const log = path.join(ctx.buildLogsDirectory, 'plaatfm.log')
  await fs.writeFile(log, 'previous compile')
  const file = name => path.join(ctx.buildDirectory, name)
  const cached = ['node_modules', 'ios/Pods', 'ios/build/CompilationCache.noindex', 'ios/build/ModuleCache.noindex']
  for (const dir of cached) {
    await fs.mkdir(file(dir), { recursive: true })
    await fs.writeFile(file(dir + '/marker'), 'cached')
  }
  await fs.writeFile(file('ios/Gymfile'), 'expired keychain')
  await fs.writeFile(file('ios/build/old.ipa'), 'old')
  const generated = file('ios/build/generated')
  await fs.mkdir(generated)
  for (const name of ['same.h', 'changed.h', 'removed.h']) {
    await fs.writeFile(path.join(generated, name), 'old')
    await fs.utimes(path.join(generated, name), 1000, 1000)
  }
  const unpack = () => ctx.runBuildPhase(BuildPhase.PREPARE_PROJECT, async () => {
    await fs.rm(ctx.buildDirectory, { recursive: true })
    await fs.mkdir(ctx.buildDirectory)
  })
  await unpack()
  await assert.rejects(fs.stat(log), { code: 'ENOENT' })
  assert.equal(await fs.readFile(log + '.previous', 'utf8'), 'previous compile')
  // Simulate cancellation before pod install and a second checkout.
  await unpack()
  assert.equal(await fs.readFile(file('node_modules/marker'), 'utf8'), 'cached')
  await assert.rejects(fs.stat(file('ios')), { code: 'ENOENT' })
  await fs.mkdir(file('ios'))
  await ctx.runBuildPhase(BuildPhase.INSTALL_PODS, async () => {
    for (const dir of cached) assert.equal(await fs.readFile(file(dir + '/marker'), 'utf8'), 'cached')
    for (const stale of ['ios/Gymfile', 'ios/build/old.ipa']) {
      await assert.rejects(fs.stat(file(stale)), { code: 'ENOENT' })
    }
    await fs.mkdir(generated)
    await fs.writeFile(path.join(generated, 'same.h'), 'old')
    await fs.writeFile(path.join(generated, 'changed.h'), 'new')
    await fs.writeFile(path.join(generated, 'added.h'), 'added')
  })
  await ctx.runBuildPhase(BuildPhase.RUN_FASTLANE, async () => {
    assert.equal((await fs.stat(path.join(generated, 'same.h'))).mtimeMs, 1000000)
    assert.equal(await fs.readFile(path.join(generated, 'changed.h'), 'utf8'), 'new')
    assert.equal(await fs.readFile(path.join(generated, 'added.h'), 'utf8'), 'added')
    await assert.rejects(fs.stat(path.join(generated, 'removed.h')), { code: 'ENOENT' })
  })
})
