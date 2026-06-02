const router  = require("express").Router();
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const db      = require("../utils/db");
const { verifyToken, JWT_SECRET } = require("../middleware/auth");

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ error: "name, email and password are required" });
    if (db.findOne("users", u => u.email === email))
      return res.status(409).json({ error: "Email already registered" });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = db.insert("users", {
      id: uuidv4(), name, email, phone: phone || "",
      passwordHash, role: role || "tenant",
      isVerified: false, bio: "", avatar: "",
      createdAt: new Date().toISOString(),
    });
    const { passwordHash: _ph, ...safe } = user;
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: safe });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "email and password are required" });
    const user = db.findOne("users", u => u.email === email);
    if (!user || !await bcrypt.compare(password, user.passwordHash))
      return res.status(401).json({ error: "Invalid email or password" });
    const { passwordHash: _ph, ...safe } = user;
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: safe });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/auth/me
router.get("/me", verifyToken, (req, res) => {
  const user = db.findOne("users", u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  const { passwordHash: _ph, ...safe } = user;
  res.json(safe);
});

module.exports = router;
