import express from "express";
import { pool } from "../db.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

/**
 * GET ROOT FOLDER
 * GET /api/folders/root
 */
router.get("/root", auth, async (req, res) => {
  try {
    let result = await pool.query(
      `SELECT *
       FROM folders
       WHERE parent_id IS NULL
       AND owner_id = $1
       ORDER BY created_at
       LIMIT 1`,
      [req.user.id]
    );

    // 🔥 AUTO-CREATE ROOT IF MISSING
    if (result.rowCount === 0) {
      result = await pool.query(
        `INSERT INTO folders (name, parent_id, owner_id)
         VALUES ($1, NULL, $2)
         RETURNING *`,
        ["My Drive", req.user.id]
      );
    }

    res.json(result.rows[0]);

  } catch (err) {
    console.error("❌ Root folder fetch error:", err);
    res.status(500).json({ error: "Failed to load root folder" });
  }
});

/**
 * CREATE FOLDER
 * POST /api/folders
 */
router.post("/", auth, async (req, res) => {
  try {
    const { name, parentId } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Folder name required" });
    }

    const result = await pool.query(
      `INSERT INTO folders (name, parent_id, owner_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, parentId || null, req.user.id]
    );

    res.json(result.rows[0]);

  } catch (err) {
    console.error("❌ Folder create error:", err);
    res.status(500).json({ error: "Folder creation failed" });
  }
});

/**
 * GET FOLDER CONTENTS
 * GET /api/folders/:id
 */
router.get("/:id", auth, async (req, res) => {
  try {
    const folderId = req.params.id;

    const folderRes = await pool.query(
      "SELECT * FROM folders WHERE id=$1 AND owner_id=$2",
      [folderId, req.user.id]
    );

    if (folderRes.rowCount === 0) {
      return res.status(404).json({ error: "Folder not found" });
    }

    const subfoldersRes = await pool.query(
      "SELECT * FROM folders WHERE parent_id=$1 ORDER BY created_at",
      [folderId]
    );

    res.json({
      folder: folderRes.rows[0],
      subfolders: subfoldersRes.rows
    });

  } catch (err) {
    console.error("❌ Folder fetch error:", err);
    res.status(500).json({ error: "Failed to load folder" });
  }
});

export default router;
