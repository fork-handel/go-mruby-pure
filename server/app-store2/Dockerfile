FROM denoland/deno:2.8.3
WORKDIR /app
COPY deno.json package.json metro.config.js app.json tsconfig.json ./
COPY public ./public
COPY src ./src
COPY assets ./assets
RUN deno install
EXPOSE 9102
CMD ["deno", "task", "serve"]
