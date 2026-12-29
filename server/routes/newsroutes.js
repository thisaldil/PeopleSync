const express = require("express");
const router = express.Router();
const multer = require("multer");
const {
  createSignedUrl,
  removeFile,
  uploadFile,
} = require("../utils/supabaseStorage");
const pool = require("../database");

// Multer middleware for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Utility: Get current timestamp
const giveCurrentDateTime = () =>
  new Date().toISOString().replace(/T/, " ").replace(/\..+/, "");

// Add new post (Specific roles only)
router.post("/posts", upload.single("attachment"), async (req, res) => {
  const { title, content, userRole } = req.body;

  // Restrict post creation to specific roles
  const allowedRoles = ["Top Lvl Manager", "Ceo"];
  if (!allowedRoles.includes(userRole)) {
    return res
      .status(403)
      .json({ error: "You are not authorized to create posts." });
  }

  let filePath = null;
  try {
    filePath = req.file
      ? await uploadFile("company-documents", "posts", req.file)
      : null;
    const attachmentUrl = await createSignedUrl("company-documents", filePath);

    const query = `
        INSERT INTO posts (title, content, attachment, created_at)
        VALUES ($1, $2, $3, $4)
      `;
    const [result] = await pool.query(query, [
      title,
      content,
      filePath,
      giveCurrentDateTime(),
    ]);

    res.status(201).json({
      message: "Post created successfully.",
      postId: result.insertId,
      attachmentUrl,
    });
  } catch (error) {
    if (filePath) {
      try {
        await removeFile("company-documents", filePath);
      } catch (cleanupError) {
        console.error("Could not remove unused post attachment:", cleanupError);
      }
    }
    console.error("Error creating post:", error);
    res.status(500).json({ error: "Failed to create post." });
  }
});

// Get all posts
router.get("/posts", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM posts ORDER BY created_at DESC"
    );
    const posts = await Promise.all(rows.map(async (post) => ({
      ...post,
      attachment: await createSignedUrl("company-documents", post.attachment),
    })));
    res.status(200).json(posts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    res.status(500).json({ error: "Failed to fetch posts." });
  }
});

router.get("/posts/created_at", async (req, res) => {
  try {
    // Query to fetch post id and created_at fields
    const [rows] = await pool.query("SELECT id, created_at FROM posts");
    res.status(200).json(rows);
  } catch (error) {
    console.error("Error fetching created_at values:", error);
    res.status(500).json({ error: "Failed to fetch created_at values." });
  }
});

// Like a post
router.post("/posts/:id/like", async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      UPDATE posts SET likes = likes + 1 WHERE id = $1
    `;
    const [result] = await pool.query(query, [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Post not found." });
    }

    res.status(200).json({ message: "Post liked successfully." });
  } catch (error) {
    console.error("Error liking post:", error);
    res.status(500).json({ error: "Failed to like post." });
  }
});

// Unlike a post
router.post("/posts/:id/unlike", async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
      UPDATE posts SET likes = likes - 1 WHERE id = $1 AND likes > 0
    `;
    const [result] = await pool.query(query, [id]);

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ error: "Post not found or already unliked." });
    }

    res.status(200).json({ message: "Post unliked successfully." });
  } catch (error) {
    console.error("Error unliking post:", error);
    res.status(500).json({ error: "Failed to unlike post." });
  }
});

// Get all likes for each post
router.get("/posts/likes", async (req, res) => {
  try {
    // Query to get the likes count for each post
    const query = `
        SELECT id, title, likes FROM posts ORDER BY created_at DESC
      `;
    const [rows] = await pool.query(query);

    if (rows.length === 0) {
      return res.status(404).json({ message: "No posts found." });
    }

    res.status(200).json(rows);
  } catch (error) {
    console.error("Error fetching likes:", error);
    res.status(500).json({ error: "Failed to fetch likes." });
  }
});

// Comment on a post
router.post("/posts/:id/comment", async (req, res) => {
  const { id } = req.params;
  const { comment, user } = req.body;

  try {
    const query = `
      INSERT INTO comments (post_id, "user", comment, created_at)
      VALUES ($1, $2, $3, $4)
    `;
    await pool.query(query, [id, user, comment, giveCurrentDateTime()]);

    res.status(201).json({ message: "Comment added successfully." });
  } catch (error) {
    console.error("Error adding comment:", error);
    res.status(500).json({ error: "Failed to add comment." });
  }
});

// Get all comments for a specific post
router.get("/posts/:id/comments", async (req, res) => {
  const { id } = req.params;

  try {
    const query = `
        SELECT * FROM comments WHERE post_id = $1 ORDER BY created_at ASC
      `;
    const [rows] = await pool.query(query, [id]);

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ message: "No comments found for this post." });
    }

    res.status(200).json(rows);
  } catch (error) {
    console.error("Error fetching comments:", error);
    res.status(500).json({ error: "Failed to fetch comments." });
  }
});

// Edit a post
router.put("/posts/:id", upload.single("attachment"), async (req, res) => {
  const { id } = req.params;
  const { title, content } = req.body;
  let newFilePath = null;
  let databaseUpdated = false;

  try {
    const [rows] = await pool.query(
      "SELECT attachment FROM posts WHERE id = $1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Post not found." });
    }

    const currentFilePath = rows[0].attachment;
    if (req.file) {
      newFilePath = await uploadFile("company-documents", "posts", req.file);
    }

    const query = `
          UPDATE posts 
          SET title = $1, content = $2, attachment = $3, updated_at = $4
          WHERE id = $5
        `;
    const [result] = await pool.query(query, [
      title,
      content,
      newFilePath || currentFilePath,
      giveCurrentDateTime(),
      id,
    ]);

    if (result.affectedRows === 0) {
      if (newFilePath) await removeFile("company-documents", newFilePath);
      return res.status(404).json({ error: "Post not found or not updated." });
    }
    databaseUpdated = true;
    if (newFilePath && currentFilePath) {
      await removeFile("company-documents", currentFilePath);
    }

    res.status(200).json({
      message: "Post updated successfully.",
      postId: id,
      attachmentUrl: await createSignedUrl(
        "company-documents",
        newFilePath || currentFilePath
      ),
    });
  } catch (error) {
    if (newFilePath && !databaseUpdated) {
      try {
        await removeFile("company-documents", newFilePath);
      } catch (cleanupError) {
        console.error("Could not remove unused post attachment:", cleanupError);
      }
    }
    console.error("Error updating post:", error);
    res.status(500).json({ error: "Failed to update post." });
  }
});

// Delete a post (Managers only)
router.delete("/posts/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      "SELECT attachment FROM posts WHERE id = $1",
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "Post not found." });
    }

    const filePath = rows[0].attachment;
    const [result] = await pool.query("DELETE FROM posts WHERE id = $1", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Post not found." });
    }
    await removeFile("company-documents", filePath);

    res.status(200).json({ message: "Post deleted successfully." });
  } catch (error) {
    console.error("Error deleting post:", error);
    res.status(500).json({ error: "Failed to delete post." });
  }
});

// Create a sticky card
router.post("/addStickyCard", async (req, res) => {
  const { title, description } = req.body;

  try {
    const [results] = await pool.query(
      `INSERT INTO sticky_card (title, description, updated_at) VALUES ($1, $2, CURRENT_TIMESTAMP)`,
      [title, description]
    );

    res.status(201).json({
      message: "Sticky card created successfully",
      cardId: results.insertId,
      title,
      description,
    });
  } catch (error) {
    console.error("Error creating sticky card:", error);
    res.status(500).json({ error: "Error creating sticky card" });
  }
});

// GET route to fetch all sticky cards
router.get("/getAllStickyCards", async (req, res) => {
  try {
    const [results] = await pool.query("SELECT * FROM sticky_card");
    res.status(200).json(results);
  } catch (error) {
    console.error("Error fetching sticky cards:", error);
    res.status(500).json({ error: "Error fetching sticky cards" });
  }
});

// GET route to fetch a sticky card by id
router.get("/getStickyCard/:id", async (req, res) => {
  const cardId = req.params.id;

  try {
    const [results] = await pool.query(
      "SELECT * FROM sticky_card WHERE id = $1",
      [cardId]
    );

    if (results.length > 0) {
      res.status(200).json(results[0]);
    } else {
      res.status(404).json({ message: "Sticky card not found" });
    }
  } catch (error) {
    console.error("Error fetching sticky card:", error);
    res.status(500).json({ error: "Error fetching sticky card" });
  }
});

// PUT route to update a sticky card
router.put("/updateStickyCard/:id", async (req, res) => {
  const cardId = req.params.id;
  const { title, description } = req.body;

  try {
    const [results] = await pool.query(
      `UPDATE sticky_card SET title = $1, description = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
      [title, description, cardId]
    );

    if (results.affectedRows > 0) {
      res.status(200).json({
        message: "Sticky card updated successfully",
        cardId,
        title,
        description,
      });
    } else {
      res.status(404).json({ message: "Sticky card not found" });
    }
  } catch (error) {
    console.error("Error updating sticky card:", error);
    res.status(500).json({ error: "Error updating sticky card" });
  }
});

// DELETE route to delete a sticky card
router.delete("/deleteStickyCard/:id", async (req, res) => {
  const cardId = req.params.id;

  try {
    const [results] = await pool.query("DELETE FROM sticky_card WHERE id = $1", [
      cardId,
    ]);

    if (results.affectedRows > 0) {
      res.status(200).json({ message: "Sticky card deleted successfully" });
    } else {
      res.status(404).json({ message: "Sticky card not found" });
    }
  } catch (error) {
    console.error("Error deleting sticky card:", error);
    res.status(500).json({ error: "Error deleting sticky card" });
  }
});

module.exports = router;
