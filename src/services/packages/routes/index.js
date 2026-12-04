import { Router } from "express";
import { addNewMember, editMemberById, getAllMembers, getMemberById } from "../controllers/member-controllers.js";
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import { patchMemberPayloadSchema, postMemberPayloadSchema } from "../validators/schema.js";
import { getAllPackages } from "../controllers/package-controllers.js";

const router = Router();

router.get("/packages", verifyToken, getAllPackages);

router.patch("/packages/:id");

router.delete("/packages/:id");

export default router;
