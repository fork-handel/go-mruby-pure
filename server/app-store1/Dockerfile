FROM denoland/deno:2.8.3
WORKDIR /app
COPY deno.json package.json metro.config.js editor.js image-editor.js ./
RUN deno install
EXPOSE 9101
CMD ["deno", "task", "serve"]
