
import React, { useState } from "react";
import { FaKey, FaEnvelope, FaEye, FaEyeSlash, FaArrowRight } from "react-icons/fa";
import logo from "../../images/X.png";
import ForgotPasswordModal from "./ForgotPassword";
import supabase from "../../supabase";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email,
          password,
        });

      if (loginError) throw loginError;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("emp_id, role")
        .eq("id", data.user.id)
        .single();

      if (profileError) {
        await supabase.auth.signOut();
        throw profileError;
      }

      localStorage.setItem("authToken", data.session.access_token);
      localStorage.setItem("empId", profile.emp_id);
      localStorage.setItem("email", data.user.email);
      localStorage.setItem("role", profile.role);
      localStorage.setItem("loginTimestamp", Date.now());

      window.location.href = "/dashboard";
    } catch (err) {
      console.error(err);
      setError("Unable to sign in. Please check your email and password.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#f4fbff] flex items-center justify-center p-4 sm:p-8">

      {/* Background Decorations */}
      <div className="absolute -top-48 -left-40 w-[550px] h-[550px] rounded-full bg-cyan-300/30 blur-[120px]" />
      <div className="absolute -bottom-48 -right-40 w-[600px] h-[600px] rounded-full bg-blue-400/20 blur-[130px]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full border border-cyan-100/70 pointer-events-none" />

      {/* Login Layout */}
      <div className="relative z-10 w-full max-w-[1150px] grid grid-cols-1 lg:grid-cols-2 bg-white/80 backdrop-blur-xl rounded-[30px] overflow-hidden shadow-[0_25px_100px_rgba(0,100,160,0.12)] border border-white">

        {/* Left Branding Section */}
        <div className="relative hidden lg:flex flex-col justify-between min-h-[650px] p-12 overflow-hidden bg-gradient-to-br from-[#00c8d9] via-[#159fd5] to-[#0753b5]">

          <div className="absolute top-[-120px] right-[-120px] w-[400px] h-[400px] rounded-full border border-white/10" />
          <div className="absolute bottom-[-180px] left-[-100px] w-[500px] h-[500px] rounded-full border border-white/10" />

          <div className="relative z-10">
            <img
              src={logo}
              alt="PeopleSync"
              className="w-[260px] h-auto object-contain"
            />
          </div>

          <div className="relative z-10 max-w-md">
            <div className="w-14 h-1 bg-white rounded-full mb-7" />

            <h1 className="text-5xl font-bold text-white leading-tight tracking-tight">
              People.
              <br />
              Process.
              <br />
              <span className="text-cyan-100">Performance.</span>
            </h1>

            <p className="text-white/80 text-base leading-7 mt-6 max-w-sm">
              A smarter way to manage your workforce, simplify operations,
              and keep your entire organization connected.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between text-white/70 text-xs">
            <span>© {new Date().getFullYear()} PeopleSync</span>
            <span>Human Resource Management System</span>
          </div>
        </div>

        {/* Right Login Section */}
        <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">

          {/* Mobile Logo */}
          <div className="flex justify-center mb-10 lg:hidden">
            <img
              src={logo}
              alt="PeopleSync"
              className="w-[230px] h-auto object-contain"
            />
          </div>

          <div className="max-w-[390px] w-full mx-auto">

            <div className="mb-9">
              <div className="inline-flex items-center px-3 py-1.5 rounded-full bg-cyan-50 border border-cyan-100 mb-5">
                <span className="w-2 h-2 rounded-full bg-cyan-500 mr-2 animate-pulse" />
                <span className="text-[11px] font-bold tracking-widest text-cyan-700 uppercase">
                  Secure Employee Portal
                </span>
              </div>

              <h2 className="text-4xl font-bold text-slate-800 tracking-tight">
                Welcome Back
              </h2>

              <p className="text-slate-500 mt-3 text-sm leading-6">
                Sign in to access your PeopleSync workspace.
              </p>
            </div>

            {error && (
              <div
                className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm"
                role="alert"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Email Address
                </label>

                <div className="relative">
                  <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />

                  <input
                    id="email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    autoComplete="username"
                    required
                    className="w-full h-[54px] pl-11 pr-4 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-800 text-sm outline-none transition-all duration-300 focus:bg-white focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700 mb-2"
                >
                  Password
                </label>

                <div className="relative">
                  <FaKey className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    autoComplete="current-password"
                    required
                    className="w-full h-[54px] pl-11 pr-12 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-800 text-sm outline-none transition-all duration-300 focus:bg-white focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100 disabled:opacity-60"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-600 transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(true)}
                  disabled={loading}
                  className="text-sm font-semibold text-cyan-700 hover:text-blue-700 transition-colors"
                >
                  Forgot Password?
                </button>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full h-[56px] flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#06c8d9] to-[#0874d5] text-white font-bold text-sm shadow-lg shadow-cyan-500/20 hover:shadow-cyan-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                <span>Sign In to PeopleSync</span>
                <FaArrowRight className="text-xs group-hover:translate-x-1 transition-transform" />
              </button>

            </form>

            <div className="mt-10 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-400">
                Protected access · PeopleSync HRMS
              </p>
            </div>

          </div>
        </div>
      </div>

      {/* Advanced Loading Overlay */}
      {loading && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#061a35]/85 backdrop-blur-xl"
          role="status"
          aria-live="polite"
          aria-label="Signing in to PeopleSync"
        >
          <div className="relative flex flex-col items-center w-[90%] max-w-[380px] p-10 rounded-[28px] border border-white/10 bg-white/[0.07] shadow-2xl">

            {/* Animated Rings */}
            <div className="relative w-32 h-32 flex items-center justify-center mb-8">

              <div className="absolute inset-0 rounded-full border-[3px] border-cyan-400/10 border-t-cyan-400 animate-spin" />

              <div
                className="absolute inset-3 rounded-full border-[3px] border-blue-400/10 border-b-blue-400 animate-spin"
                style={{ animationDirection: "reverse", animationDuration: "1.5s" }}
              />

              <div className="absolute inset-6 rounded-full bg-gradient-to-br from-cyan-400/20 to-blue-500/20 animate-pulse" />

              <img
                src={logo}
                alt=""
                className="relative z-10 w-16 h-auto object-contain brightness-0 invert"
              />

            </div>

            <h2 className="text-white text-2xl font-bold tracking-wide">
              Signing You In
            </h2>

            <p className="text-cyan-100/60 text-sm mt-3 text-center">
              Establishing your secure PeopleSync session...
            </p>

            {/* Animated Loading Bar */}
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden mt-9">
              <div
                className="h-full w-1/2 rounded-full bg-gradient-to-r from-cyan-400 to-blue-400 animate-loading"
              />
            </div>

            <p className="text-white/40 text-[10px] tracking-[3px] uppercase mt-5">
              Please wait
            </p>

          </div>

          <style>{`
            @keyframes loading {
              0% { transform: translateX(-110%); }
              100% { transform: translateX(220%); }
            }
            .animate-loading {
              animation: loading 1.3s ease-in-out infinite;
            }
          `}</style>
        </div>
      )}

      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
      />

    </div>
  );
};

export default Login;
