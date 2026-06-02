const router = require("express").Router();
const { verifyToken } = require("../middleware/auth");
const db = require("../utils/db");

router.get("/:id", (req, res) => {
  const u = db.findOne("users", u => u.id === req.params.id);
  if (!u) return res.status(404).json({ error: "User not found" });
  const { passwordHash: _, ...safe } = u;
  res.json(safe);
});

router.put("/profile", verifyToken, (req, res) => {
  const { name, phone, bio } = req.body;
  const u = db.update("users", u => u.id === req.user.id, { name, phone, bio });
  if (!u) return res.status(404).json({ error: "User not found" });
  const { passwordHash: _, ...safe } = u;
  res.json(safe);
});

module.exports = router;
