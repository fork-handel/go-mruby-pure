FROM denoland/deno:2.8.3
WORKDIR /app
COPY deno.json package.json metro.config.js editor.js ./
RUN deno install
EXPOSE 9102
CMD ["deno", "task", "serve"]
