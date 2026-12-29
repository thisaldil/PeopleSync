const crypto = require("crypto");
const supabase = require("../config/supabase");

const safeFileName = (name) =>
  Array.from(name)
    .map((character) =>
      character === "/" ||
      character === "\\" ||
      character.charCodeAt(0) < 32
        ? "_"
        : character
    )
    .join("")
    .replace(/^\.+/, "");

async function uploadFile(bucket, prefix, file) {
  if (!file || !file.buffer) {
    throw new Error("A file buffer is required for upload.");
  }

  const filePath = `${prefix}/${crypto.randomUUID()}-${safeFileName(
    file.originalname
  )}`;
  const { error } = await supabase.storage.from(bucket).upload(filePath, file.buffer, {
    contentType: file.mimetype || "application/octet-stream",
    upsert: false,
  });
  if (error) throw error;

  return filePath;
}

async function createSignedUrl(bucket, filePath) {
  if (!filePath) return null;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

async function removeFile(bucket, filePath) {
  if (!filePath) return;
  const { error } = await supabase.storage.from(bucket).remove([filePath]);
  if (error) throw error;
}

module.exports = { createSignedUrl, removeFile, uploadFile };
