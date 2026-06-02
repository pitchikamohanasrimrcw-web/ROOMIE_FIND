const router = require("express").Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../utils/db");
const { verifyToken } = require("../middleware/auth");

router.post("/", verifyToken, (req, res) => {
  const { targetId, targetType, rating, comment } = req.body;
  if (!targetId || !rating)
    return res.status(400).json({ error: "targetId and rating are required" });
  res.status(201).json(db.insert("reviews", {
    id: uuidv4(), reviewerId: req.user.id, targetId,
    targetType: targetType || "listing",
    rating: Number(rating), comment: comment || "",
    createdAt: new Date().toISOString(),
  }));
});

router.get("/:targetId", (req, res) => {
  const rs = db.findMany("reviews", r => r.targetId === req.params.targetId);
  res.json(rs.map(r => {
    const u = db.findOne("users", u => u.id === r.reviewerId);
    const { passwordHash: _, ...safe } = u || {};
    return { ...r, reviewer: safe };
  }));
});

module.exports = router;
