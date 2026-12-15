import { Router } from "express"

import authentication from "../services/authentications/routes/index.js"
import members from "../services/members/routes/index.js"
import packages from "../services/packages/routes/index.js"
import products from "../services/products/routes/index.js"
import subscriptions from "../services/subscriptions/routes/index.js"
import transactions from "../services/transactions/routes/index.js"
import visits from "../services/visits/routes/index.js"
import ai from "../services/ai/routes/index.js"
import dashboard from "../services/dashboard/routes/index.js"

const router = Router();

router.use("/", authentication)
router.use("/", members)
router.use("/", packages)
router.use("/", products)
router.use("/", subscriptions)
router.use("/", transactions)
router.use("/", visits)
router.use("/", ai)
router.use("/", dashboard)

export default router;