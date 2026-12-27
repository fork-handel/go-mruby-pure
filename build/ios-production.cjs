#!/usr/bin/env node
const { spawnSync } = require('node:child_process')
const path = require('node:path')

const launcher = path.resolve(__dirname, '../bin/build-ios-locally')
const result = spawnSync(launcher, ['production', ...process.argv.slice(2)], { stdio: 'inherit' })
if (result.error) throw result.error
process.exitCode = result.status ?? 1
