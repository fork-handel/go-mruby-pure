#!/usr/bin/env node
// Resolve the same Expo modules as the pinned local plugin, including under pnpm.
const { createRequire } = require('node:module')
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
async function moveCache(from, to, relative) {
  const source = path.join(from, relative)
  const destination = path.join(to, relative)
  const stat = await fs.lstat(source).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!stat?.isDirectory()) return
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
        const result = await run()
        await moveCache(cache, this.buildDirectory, 'node_modules')
        return result
      }
      // Prebuild must see a fresh native tree. CocoaPods then reconciles the
      // restored sandbox with the new Podfile before Fastlane runs.
      if (name === BuildPhase.INSTALL_PODS) {
        for (const dir of nativeCaches) await moveCache(cache, project, dir)
      }
      return run()
    }, options)
  }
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
    const ctx = new LocalIOSContext(job, {
      workingdir, metadata, skipNativeBuild, logBuffer,
      logger: createLogger(job.loggerLevel),
      env: Object.fromEntries(Object.entries(env).filter(([, value]) => value != null)),
      async uploadArtifact({ artifact, logger }) {
        if ([ManagedArtifactType.APPLICATION_ARCHIVE, ManagedArtifactType.BUILD_ARTIFACTS].includes(artifact.type)) {
          return prepareArtifacts(artifact.paths, logger)
        }
        return { filename: null }
      },
    })
    const artifacts = await Builders.iosBuilder(ctx)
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
module.exports = { LocalIOSContext }
