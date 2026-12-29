const express = require("express");
const router = express.Router();
const supabase = require("../config/supabase");

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user || !data.session) {
    return res.status(401).json({ message: "Invalid login credentials" });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("emp_id, role")
    .eq("id", data.user.id)
    .single();

  if (profileError || !profile) {
    return res.status(403).json({ error: "User profile is not configured" });
  }

  return res.status(200).json({
    message: "Login successful",
    token: data.session.access_token,
    refreshToken: data.session.refresh_token,
    employeeId: profile.emp_id,
    email: data.user.email,
    role: profile.role,
  });
});

router.post("/requestPasswordReset", async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: "Email is required" });

  const redirectTo = process.env.PASSWORD_RESET_REDIRECT_URL;
  if (!redirectTo) {
    return res.status(500).json({ error: "Password reset URL is not configured" });
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    console.error("Password reset request failed:", error);
    return res.status(500).json({ error: "Unable to send password reset email" });
  }

  return res.status(200).json({
    message: "If an account exists for this address, a reset email was sent.",
  });
});

module.exports = router;
