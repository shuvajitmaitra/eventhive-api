import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/", eventController.getAllEvents);
router.post("/", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.createEvent);
export const eventRouter = router;
