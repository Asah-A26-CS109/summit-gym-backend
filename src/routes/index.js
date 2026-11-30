import authentication from "../services/authentications/routes/index.js"
import { Router } from "express"

const router = Router();

router.use("/", authentication)

export default router;