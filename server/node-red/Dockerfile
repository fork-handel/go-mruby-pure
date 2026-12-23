FROM nodered/node-red:latest
COPY settings.js /usr/src/node-red/settings.js
# entrypoint.sh runs red.js with --userDir /data and these arguments.
CMD ["--settings", "/usr/src/node-red/settings.js"]
