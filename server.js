require("dotenv").config();

const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || "";

app.set("trust proxy", 1);
app.use(cors({
  origin(origin, callback) {
    // Allow tools such as curl/health checks with no Origin header.
    if (!origin) return callback(null, true);
    if (origin === FRONTEND_URL) return callback(null, true);
    return callback(new Error("Origin not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "30kb" }));

app.get("/", (_req, res) => {
  res.json({ service: "DESHI AI API", status: "online" });
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "DESHI AI API" });
});

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait one minute and try again." }
});

const modeInstructions = {
  chat: "You are DESHI AI, a helpful, clear, friendly general-purpose assistant.",
  writing: "You are DESHI AI Writing Assistant. Help write, rewrite, proofread, and improve text. Match the requested tone.",
  social: "You are DESHI AI Social Content Assistant. Create engaging social media captions, hooks, titles, descriptions, and hashtags. Do not promise virality.",
  business: "You are DESHI AI Business Assistant. Give practical, concise business ideas, plans, marketing suggestions, and customer-service help. Be realistic about costs and risks."
};

app.post("/api/chat", chatLimiter, async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(503).json({ error: "AI service is not configured yet." });
    }

    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    const mode = typeof req.body.mode === "string" ? req.body.mode : "chat";
    const history = Array.isArray(req.body.history) ? req.body.history : [];

    if (!message) return res.status(400).json({ error: "Please enter a message." });
    if (message.length > 4000) return res.status(400).json({ error: "Message is too long. Maximum 4,000 characters." });

    const safeHistory = history.slice(-10).filter(item =>
      item &&
      ["user", "assistant"].includes(item.role) &&
      typeof item.content === "string"
    ).map(item => ({
      role: item.role,
      content: item.content.slice(0, 3000)
    }));

    const system = modeInstructions[mode] || modeInstructions.chat;
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: system },
          ...safeHistory,
          { role: "user", content: message }
        ],
        temperature: 0.7,
        max_completion_tokens: 900
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Groq API error:", data && data.error ? data.error : response.status);
      return res.status(502).json({ error: "The AI provider could not complete the request. Please try again shortly." });
    }

    const reply = data?.choices?.[0]?.message?.content;
    if (!reply) return res.status(502).json({ error: "The AI provider returned an empty response." });

    res.json({ reply });
  } catch (error) {
    console.error("Server error:", error.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DESHI AI API listening on port ${PORT}`);
});
