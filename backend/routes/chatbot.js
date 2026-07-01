const express = require('express')
const { chatWithBot } = require('../controllers/chatbotController')
const requireAuth = require('../middleware/requireauth')

const router = express.Router()

// POST /api/chatbot
router.post("/", requireAuth, chatWithBot);

module.exports = router;