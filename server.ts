import index from "./index.html";

const port = Number(process.env.PORT ?? 5173);

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  development: true,
  routes: {
    "/": index,
    "/sw.js": new Response(Bun.file("./sw.js")),
    "/manifest.webmanifest": new Response(Bun.file("./manifest.webmanifest")),
    "/icons/:file": (req) => new Response(Bun.file(`./public/icons/${req.params.file}`)),
  },
});

console.log(`Jurnal Harian SMK TTH berjalan di ${server.url}`);
