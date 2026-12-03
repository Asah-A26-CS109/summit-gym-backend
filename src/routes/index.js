import { Router } from "express"

import authentication from "../services/authentications/routes/index.js"
import members from "../services/members/routes/index.js"

const router = Router();

router.use("/", authentication)
router.use("/", members)

export default router;