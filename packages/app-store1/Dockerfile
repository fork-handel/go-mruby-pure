FROM denoland/deno:2.8.3
WORKDIR /app
COPY . .
RUN deno install
EXPOSE 8081
CMD ["deno", "task", "serve"]
