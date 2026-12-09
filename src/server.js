import "dotenv/config";
import express from "express"
import routes from "./routes/index.js";
import ErrorHandler from "./middlewares/error.js";
import swaggerUi from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/api/v1", routes);

app.use(ErrorHandler)

const port = process.env.PORT;
const host = process.env.HOST;

app.listen(port, async () => {
  console.log(`Server running at http://${host}:${port}`);
});