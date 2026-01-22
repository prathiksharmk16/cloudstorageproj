import express from "express";
import multer from "multer";
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../s3.js";
import { pool } from "../db.js";
import { auth } from "../middleware/auth.js";
import { randomUUID } from "crypto";

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/* ======================================================
   🔓 PUBLIC SHARED FILE (NO AUTH)
   MUST BE FIRST — VERY IMPORTANT
   GET /api/files/shared/:token
   ====================================================== */
router.get("/shared/:token", async (req, res) => {
  try {
    const { token } = req.params;

    const result = await pool.query(
      `SELECT name, s3_key
       FROM files
       WHERE share_token = $1`,
      [token]
    );

    if (result.rowCount === 0) {
      return res.status(404).send("Invalid or expired share link");
    }

    const file = result.rows[0];

    const signedUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: file.s3_key
      }),
      { expiresIn: 300 }
    );

    // ✅ Redirect browser to file
    res.redirect(signedUrl);

  } catch (err) {
    console.error("❌ Shared file error:", err);
    res.status(500).send("Failed to open shared file");
  }
});

/* ======================================================
   📤 UPLOAD FILE
   POST /api/files/upload
   ====================================================== */
router.post("/upload", auth, upload.single("file"), async (req, res) => {
  try {
    const { folderId } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: "No file uploaded" });
    if (!folderId) return res.status(400).json({ error: "folderId required" });

    const key = `${req.user.id}/${randomUUID()}-${file.originalname}`;

    await s3.send(
      new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype
      })
    );

    const result = await pool.query(
      `INSERT INTO files
       (name, s3_key, size, mime_type, folder_id, owner_id)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [
        file.originalname,
        key,
        file.size,
        file.mimetype,
        folderId,
        req.user.id
      ]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).json({ error: "Upload failed" });
  }
});

/* ======================================================
   📄 LIST FILES
   GET /api/files?folderId=UUID
   ====================================================== */
router.get("/", auth, async (req, res) => {
  try {
    const { folderId } = req.query;
    if (!folderId) return res.status(400).json({ error: "folderId required" });

    const result = await pool.query(
      `SELECT id, name, size, mime_type, created_at
       FROM files
       WHERE folder_id=$1 AND owner_id=$2
       ORDER BY created_at DESC`,
      [folderId, req.user.id]
    );

    res.json({ files: result.rows });
  } catch (err) {
    console.error("❌ List files error:", err);
    res.status(500).json({ error: "Failed to list files" });
  }
});

/* ======================================================
   📥 DOWNLOAD FILE (AUTH)
   GET /api/files/:id/download
   ====================================================== */
router.get("/:id/download", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT name, s3_key
       FROM files
       WHERE id=$1 AND owner_id=$2`,
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    const file = result.rows[0];

    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: file.s3_key
      }),
      { expiresIn: 300 }
    );

    res.json({ url });
  } catch (err) {
    console.error("❌ Download error:", err);
    res.status(500).json({ error: "Download failed" });
  }
});

/* ======================================================
   🔗 CREATE SHARE LINK
   POST /api/files/:id/share
   ====================================================== */
router.post("/:id/share", auth, async (req, res) => {
  try {
    const token = randomUUID();

    const result = await pool.query(
      `UPDATE files
       SET share_token=$1
       WHERE id=$2 AND owner_id=$3
       RETURNING id`,
      [token, req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    res.json({
      shareUrl: `http://localhost:8081/api/files/shared/${token}`
    });
  } catch (err) {
    console.error("❌ Share error:", err);
    res.status(500).json({ error: "Share failed" });
  }
});

/* ======================================================
   ✏️ RENAME FILE
   ====================================================== */
router.put("/:id/rename", auth, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "Name required" });

    await pool.query(
      `UPDATE files SET name=$1 WHERE id=$2 AND owner_id=$3`,
      [name, req.params.id, req.user.id]
    );

    res.json({ message: "Renamed" });
  } catch {
    res.status(500).json({ error: "Rename failed" });
  }
});

/* ======================================================
   📦 MOVE FILE
   ====================================================== */
router.put("/:id/move", auth, async (req, res) => {
  try {
    const { folderId } = req.body;

    await pool.query(
      `UPDATE files SET folder_id=$1 WHERE id=$2 AND owner_id=$3`,
      [folderId, req.params.id, req.user.id]
    );

    res.json({ message: "Moved" });
  } catch {
    res.status(500).json({ error: "Move failed" });
  }
});

/* ======================================================
   🗑️ DELETE FILE
   ====================================================== */
router.delete("/:id", auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s3_key FROM files WHERE id=$1 AND owner_id=$2`,
      [req.params.id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    await s3.send(
      new DeleteObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: result.rows[0].s3_key
      })
    );

    await pool.query(
      `DELETE FROM files WHERE id=$1 AND owner_id=$2`,
      [req.params.id, req.user.id]
    );

    res.json({ message: "Deleted" });
  } catch {
    res.status(500).json({ error: "Delete failed" });
  }
});

export default router;
