import { Router } from "express";
import { addNewMember, editMemberById, getAllMembers, getMemberById } from "../controllers/member-controllers.js"
import verifyToken from "../../../middlewares/auth.js";
import validate from "../../../middlewares/validate.js";
import { patchMemberPayloadSchema, postMemberPayloadSchema } from "../validators/schema.js";

const router = Router();

router.get("/members", verifyToken, getAllMembers)

router.get("/members/:id", verifyToken, getMemberById)

router.post("/members", verifyToken, validate(postMemberPayloadSchema), addNewMember)

router.patch("/members/:id", verifyToken, validate(patchMemberPayloadSchema), editMemberById)

export default router