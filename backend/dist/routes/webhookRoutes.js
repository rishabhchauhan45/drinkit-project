"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const ghlWebhookController_1 = require("../controllers/ghlWebhookController");
const router = express_1.default.Router();
router.post('/ghl', ghlWebhookController_1.ghlWebhookController.handleGhlWebhook);
exports.default = router;
