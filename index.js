// Local/Railway-compatible HTTP entry point.
// Vercel imports the Express app directly from api/index.js.
const app = require("./server/server.js");

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`CodeLab Academy backend running on port ${PORT}`);
});
