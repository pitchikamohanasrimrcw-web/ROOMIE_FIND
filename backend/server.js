// ──────────────────────────────────────────────────────
// RoomieFind – server.js   (localhost-ready)
// ──────────────────────────────────────────────────────
const express   = require("express");
const http      = require("http");
const cors      = require("cors");
const { Server } = require("socket.io");
const { v4: uuidv4 } = require("uuid");
const db        = require("./utils/db");

const authRoutes    = require("./routes/auth");
const listingRoutes = require("./routes/listings");
const matchRoutes   = require("./routes/matches");
const chatRoutes    = require("./routes/chat");
const reviewRoutes  = require("./routes/reviews");
const userRoutes    = require("./routes/users");

const app    = express();
const server = http.createServer(app);

// ── CORS (configured once) ─────────────────────────────
const ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const corsOptions = {
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    cb(new Error(`CORS: "${origin}" not allowed`));
  },
  credentials: true,
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

// ── Body parsing ───────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// ── Socket.io ──────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: ALLOWED_ORIGINS, methods: ["GET","POST"], credentials: true },
});
app.set("io", io);

// ── Routes ─────────────────────────────────────────────
app.use("/api/auth",     authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/matches",  matchRoutes);
app.use("/api/chat",     chatRoutes);
app.use("/api/reviews",  reviewRoutes);
app.use("/api/users",    userRoutes);

app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", app: "RoomieFind", timestamp: new Date().toISOString() })
);

app.use((_req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

// ── Socket events ──────────────────────────────────────
io.on("connection", socket => {
  socket.on("join_room", ({ roomId }) => socket.join(roomId));

  socket.on("send_message", ({ roomId, senderId, receiverId, content }) => {
    if (!content?.trim()) return;
    const msg = {
      id: uuidv4(), roomId, senderId, receiverId,
      content: content.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
    };
    const msgs = db.findAll("messages");
    msgs.push(msg);
    db.writeAll("messages", msgs);
    io.to(roomId).emit("new_message", msg);
  });

  socket.on("typing",      ({ roomId, userId }) => socket.to(roomId).emit("user_typing", { userId }));
  socket.on("stop_typing", ({ roomId })         => socket.to(roomId).emit("user_stop_typing"));
});

// ── Start ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n  RoomieFind API   →  http://localhost:${PORT}`);
  console.log(`  Health check     →  http://localhost:${PORT}/api/health\n`);
});
