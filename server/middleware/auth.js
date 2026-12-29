const { AsyncLocalStorage } = require("node:async_hooks");
const supabase = require("../config/supabase");

const authContext = new AsyncLocalStorage();

const requireAuth = async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: "Authentication required" });
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(match[1]);

    if (authError || !user) {
      return res.status(401).json({ error: "Invalid or expired session" });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, emp_id, role")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return res.status(403).json({ error: "User profile is not configured" });
    }

    req.user = {
      id: user.id,
      email: user.email,
      empId: profile.emp_id,
      role: profile.role,
    };

    return authContext.run(req.user, () => next());
  } catch (error) {
    console.error("Authentication verification failed:", error);
    return res.status(500).json({ error: "Unable to verify session" });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: "Insufficient permissions" });
  }

  return next();
};

module.exports = {
  authContext,
  requireAuth,
  requireRole,
};
