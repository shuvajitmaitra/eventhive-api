import { Router } from "express";
import { eventController } from "./event.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getEventById);
router.post("/", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.createEvent);
router.patch("/:id", authMiddleware.verifyToken, authMiddleware.requireOrganizer, eventController.updateEvent);
export const eventRouter = router;
