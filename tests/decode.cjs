const { PNG } = require("../node_modules/pngjs");
const jsQR = require("../node_modules/jsqr");
let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const png = PNG.sync.read(Buffer.from(s.split(",")[1], "base64"));
  const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  process.stdout.write(r ? r.data : "");
});
