#!/usr/bin/env node
// Resolve the same Expo modules as the pinned local plugin, including under pnpm.
const { createRequire } = require('node:module')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs/promises')
const path = require('node:path')
const plugin = createRequire(require.resolve('eas-cli-local-build-plugin'))
const { BuildContext, Builders, SkipNativeBuildError } = plugin('@expo/build-tools')
const { ArchiveSourceType, BuildPhase, ManagedArtifactType, Platform } = plugin('@expo/eas-build-job')
const { createLogger, logBuffer } = plugin('./logger')
const { listenForInterrupts } = plugin('./exit')
const { parseInputAsync } = plugin('./parseInput')
const { checkRuntimeAsync } = plugin('./checkRuntime')
const { prepareArtifacts } = plugin('./artifacts')
const config = plugin('./config').default

// Expo deletes build/ before unpacking the archive. Move caches on the same
// filesystem so even a cancelled build can supply the next run's compiler hits.
const nativeCaches = ['ios/Pods', 'ios/build/CompilationCache.noindex', 'ios/build/ModuleCache.noindex']
const nativeInputs = ['targets', 'modules', 'ios/plaatfm', 'ios/build/generated',
  'ios/build/rncore-facades', 'ios/build/rndeps-facades']

async function isDirectory(name) {
  try {
    return (await fs.lstat(name)).isDirectory()
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return false
  }
}

// Expo and codegen replace these trees even if their contents are identical.
// Sync into the old tree without -t so unchanged files retain their timestamps.
async function reconcileInputs(project, cache, dir) {
  const old = path.join(cache, dir)
  const fresh = path.join(project, dir)
  if (!await isDirectory(old)) return
  if (await isDirectory(fresh)) {
    execFileSync('rsync', ['-rlpc', '--delete', fresh + '/', old + '/'])
    await fs.rm(fresh, { recursive: true })
    await fs.rename(old, fresh)
  } else {
    await fs.rm(old, { recursive: true })
  }
}

async function moveCache(from, to, relative) {
  const source = path.join(from, relative)
  const destination = path.join(to, relative)
  if (!await isDirectory(source)) return
  await fs.mkdir(path.dirname(destination), { recursive: true })
  await fs.rename(source, destination)
}

class LocalIOSContext extends BuildContext {
  async runBuildPhase(name, run, options) {
    const cache = path.join(this.workingdir, 'cache')
    const project = this.getReactNativeProjectDirectory()
    return super.runBuildPhase(name, async () => {
      if (name === BuildPhase.PREPARE_PROJECT) {
        // Expo tails the first *.log from byte zero before Gym opens its log.
        // Keep the previous run available without replaying it as live output.
        await fs.mkdir(this.buildLogsDirectory, { recursive: true })
        for (const file of await fs.readdir(this.buildLogsDirectory, { withFileTypes: true })) {
          if (file.isFile() && file.name.endsWith('.log')) {
            const log = path.join(this.buildLogsDirectory, file.name)
            await fs.rename(log, log + '.previous')
          }
        }
        await moveCache(this.buildDirectory, cache, 'node_modules')
        for (const dir of nativeCaches) await moveCache(project, cache, dir)
        for (const dir of nativeInputs) {
          // An interrupted prebuild may have left a partial tree in the checkout.
          if (!await isDirectory(path.join(cache, dir))) await moveCache(project, cache, dir)
        }
        const result = await run()
        await moveCache(cache, this.buildDirectory, 'node_modules')
        return result
      }
      // Prebuild must see a fresh native tree. CocoaPods then reconciles the
      // restored sandbox with the new Podfile before Fastlane runs.
      if (name === BuildPhase.INSTALL_PODS) {
        for (const dir of nativeCaches) await moveCache(cache, project, dir)
      }
      if (name === BuildPhase.RUN_FASTLANE) {
        for (const dir of nativeInputs) await reconcileInputs(project, cache, dir)
      }
      return run()
    }, options)
  }
}

async function publishIPA(source, directory) {
  await fs.mkdir(directory, { recursive: true })
  const filename = path.join(directory, 'plaatfm.ipa')
  // Replace the last successful export atomically, including across volumes.
  try {
    await fs.rename(source, filename)
  } catch (error) {
    if (error.code !== 'EXDEV') throw error
    const staging = filename + '.' + process.pid
    try {
      await fs.copyFile(source, staging)
      await fs.rename(staging, filename)
    } finally {
      await fs.rm(staging, { force: true })
    }
    await fs.unlink(source)
  }
  return { filename }
}

async function main() {
  listenForInterrupts()
  const { job, metadata } = await parseInputAsync()
  const { workingdir, skipNativeBuild } = config
  if (job.platform !== Platform.IOS || job.projectArchive.type !== ArchiveSourceType.PATH) {
    throw new Error('Expected a local iOS build archive')
  }
  try {
    await checkRuntimeAsync(job)
    for (const dir of ['artifacts', 'build', 'temporary-custom-build', 'custom-build', 'env', 'bin']) {
      await fs.mkdir(path.join(workingdir, dir), { recursive: true })
    }
    const env = {
      ...process.env,
      EAS_BUILD: '1',
      EAS_BUILD_RUNNER: 'local-build-plugin',
      EAS_BUILD_PLATFORM: job.platform,
      EAS_BUILD_WORKINGDIR: path.join(workingdir, 'build'),
      EAS_BUILD_PROFILE: metadata.buildProfile,
      EAS_BUILD_GIT_COMMIT_HASH: metadata.gitCommitHash,
      EAS_BUILD_USERNAME: metadata.username ?? job.username,
      EAS_BUILD_IOS_BUILD_NUMBER: job.version?.buildNumber,
      EAS_BUILD_IOS_APP_VERSION: job.version?.appVersion,
    }
    let pendingIPA
    const ctx = new LocalIOSContext(job, {
      workingdir, metadata, skipNativeBuild, logBuffer,
      logger: createLogger(job.loggerLevel),
      env: Object.fromEntries(Object.entries(env).filter(([, value]) => value != null)),
      async uploadArtifact({ artifact, logger }) {
        if (artifact.type === ManagedArtifactType.APPLICATION_ARCHIVE && !config.artifactPath &&
            artifact.paths.length === 1 && artifact.paths[0].endsWith('.ipa')) {
          // Expo still reads the archive for version metadata and completion hooks.
          pendingIPA = artifact.paths[0]
          return { filename: pendingIPA }
        }
        if ([ManagedArtifactType.APPLICATION_ARCHIVE, ManagedArtifactType.BUILD_ARTIFACTS].includes(artifact.type)) {
          return prepareArtifacts(artifact.paths, logger)
        }
        return { filename: null }
      },
    })
    const artifacts = await Builders.iosBuilder(ctx)
    if (pendingIPA) {
      const directory = process.env.EAS_LOCAL_BUILD_ARTIFACTS_DIR || path.resolve('tmp')
      artifacts.APPLICATION_ARCHIVE = (await publishIPA(pendingIPA, directory)).filename
    }
    console.log('Build successful', artifacts.APPLICATION_ARCHIVE)
  } catch (error) {
    if (!(error instanceof SkipNativeBuildError)) throw error
    console.log(error.message)
  } finally {
    await fs.rm(job.projectArchive.path, { force: true })
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error)
    process.exitCode = 1
  })
}
module.exports = { LocalIOSContext, publishIPA }
