// Port of web-pkg/src/composables/webWorkers/tokenTimerWorker/worker.ts.
// A static file rather than a Blob: the server's CSP is `child-src 'self'`
// with no `worker-src`, which refuses blob: workers outright.
let timerId

const resetTimer = () => {
  clearTimeout(timerId)
  timerId = undefined
}

self.onmessage = (e) => {
  const { topic, expiry, expiryThreshold } = JSON.parse(e.data)

  if (topic === 'reset') {
    resetTimer()
    return
  }

  let timerInSeconds = expiry - expiryThreshold
  if (timerInSeconds <= 0) {
    timerInSeconds = 1
  }

  resetTimer()

  timerId = setTimeout(() => {
    postMessage(true)
  }, timerInSeconds * 1000)
}
