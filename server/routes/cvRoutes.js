const express = require("express");
const router = express.Router();
const pool = require("../database");
const nodemailer = require("nodemailer");
const multer = require("multer");
const {
  createSignedUrl,
  removeFile,
  uploadFile,
} = require("../utils/supabaseStorage");

// Multer Middleware for File Uploads
const upload = multer({ storage: multer.memoryStorage() });

// Create New Pre-Approval Record
router.post("/preApprovals", upload.single("cv"), async (req, res) => {
  const { department, position, status = "Pending", name } = req.body;
  let filePath = null;

  try {
    filePath = await uploadFile("company-documents", "pre-approvals", req.file);
    const downloadURL = await createSignedUrl("company-documents", filePath);

    const query = `
      INSERT INTO pre_approvals (department, position, status, cv, name)
      VALUES ($1, $2, $3, $4, $5)
    `;
    const [result] = await pool.query(query, [
      department,
      position,
      status,
      filePath,
      name,
    ]);

    res.status(201).json({
      message: "Pre-approval record created successfully.",
      id: result.insertId,
      cvURL: downloadURL,
    });
  } catch (error) {
    if (filePath) {
      try {
        await removeFile("company-documents", filePath);
      } catch (cleanupError) {
        console.error("Could not remove unused pre-approval upload:", cleanupError);
      }
    }
    console.error("Error creating pre-approval record:", error);
    res.status(500).json({ error: "Failed to create pre-approval record." });
  }
});

// Fetch All Pre-Approvals
router.get("/preApprovals", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM pre_approvals");

    // Map through each row and modify the cv field to ensure it's returned correctly
    const preApprovalsWithUrls = await Promise.all(rows.map(async (row) => ({
        ...row,
        cv: await createSignedUrl("company-documents", row.cv),
      })));

    res.status(200).json(preApprovalsWithUrls);
  } catch (error) {
    console.error("Error fetching pre-approvals:", error);
    res.status(500).json({ error: "Failed to fetch pre-approvals." });
  }
});

// Fetch Single Pre-Approval by ID
router.get("/preApprovals/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      "SELECT * FROM pre_approvals WHERE id = $1",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Pre-approval record not found." });
    }

    // Modify the row to ensure the cv URL is sent correctly
    const preApproval = {
      ...rows[0],
      cv: await createSignedUrl("company-documents", rows[0].cv),
    };

    res.status(200).json(preApproval);
  } catch (error) {
    console.error("Error fetching pre-approval record:", error);
    res.status(500).json({ error: "Failed to fetch pre-approval record." });
  }
});

// Update Pre-Approval Record
router.put("/preApprovals/:id", upload.single("cv"), async (req, res) => {
  const { id } = req.params;
  const { department, position, status, name } = req.body;
  let newFilePath = null;
  let oldFilePath = null;
  let databaseUpdated = false;

  try {
    let downloadURL = null;
    if (req.file) {
      const [existingRows] = await pool.query(
        "SELECT cv FROM pre_approvals WHERE id = $1",
        [id]
      );
      if (existingRows.length === 0) {
        return res.status(404).json({ error: "Pre-approval record not found." });
      }
      oldFilePath = existingRows[0].cv;
      newFilePath = await uploadFile(
        "company-documents",
        "pre-approvals",
        req.file
      );
      downloadURL = await createSignedUrl("company-documents", newFilePath);
    }

    // Update the pre-approval record in the database
    const query = `
      UPDATE pre_approvals
      SET department = $1, position = $2, status = $3, name = $4,
          cv = COALESCE($5, cv)
      WHERE id = $6;
    `;
    const [result] = await pool.query(query, [
      department,
      position,
      status,
      name,
      newFilePath,
      id,
    ]);

    // Check if the record was found and updated
    if (result.affectedRows === 0) {
      if (newFilePath) await removeFile("company-documents", newFilePath);
      return res.status(404).json({ error: "Pre-approval record not found." });
    }
    databaseUpdated = true;
    if (newFilePath && oldFilePath) {
      await removeFile("company-documents", oldFilePath);
    }

    // Respond with the updated data (return downloadURL if it's updated)
    res.status(200).json({
      message: "Pre-approval record updated successfully.",
      cvURL: downloadURL || "No changes to CV",
    });
  } catch (error) {
    if (newFilePath && !databaseUpdated) {
      try {
        await removeFile("company-documents", newFilePath);
      } catch (cleanupError) {
        console.error("Could not remove unused pre-approval upload:", cleanupError);
      }
    }
    console.error("Error updating pre-approval record:", error);
    res.status(500).json({ error: "Failed to update pre-approval record." });
  }
});

// Delete Pre-Approval Record
router.delete("/preApprovals/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await pool.query(
      "SELECT cv FROM pre_approvals WHERE id = $1",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Pre-approval record not found." });
    }

    const filePath = rows[0].cv;
    const [result] = await pool.query(
      "DELETE FROM pre_approvals WHERE id = $1",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Pre-approval record not found." });
    }
    await removeFile("company-documents", filePath);

    res
      .status(200)
      .json({ message: "Pre-approval record deleted successfully." });
  } catch (error) {
    console.error("Error deleting pre-approval record:", error);
    res.status(500).json({ error: "Failed to delete pre-approval record." });
  }
});

module.exports = router;
