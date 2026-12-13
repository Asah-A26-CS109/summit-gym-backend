import "dotenv/config";
import express from "express"
import routes from "./routes/index.js";
import ErrorHandler from "./middlewares/error.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import cors from "cors";
import morgan from "morgan";

const app = express();

app.set("trust proxy", true);
app.use(
  morgan((tokens, req, res) => {
    const status = Number(tokens.status(req, res));
    const statusColor =
      status >= 500 ? "\x1b[31m" // merah
      : status >= 400 ? "\x1b[33m" // kuning
      : status >= 300 ? "\x1b[36m" // cyan
      : "\x1b[32m"; // hijau

    const timeWIB = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Jakarta" });
    const reset = "\x1b[0m";
    const dim = "\x1b[90m";
    const cyan = "\x1b[36m";
    const bold = "\x1b[1m";

    return [
      `${dim}[${timeWIB} WIB]${reset}`,
      `${cyan}${tokens["remote-addr"](req, res)}${reset}`,
      `${bold}${tokens.method(req, res)}${reset}`,
      tokens.url(req, res),
      `${statusColor}${status}${reset}`,
      `${dim}${tokens["response-time"](req, res)} ms${reset}`,
    ].join(" ");
  })
);
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server backend berjalan",
    data: { status: "ok" },
  });
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", routes);

app.use(ErrorHandler)

const port = process.env.PORT;
const host = process.env.HOST;

app.listen(port, async () => {
  console.log(`Server running at http://${host}:${port}`);
});