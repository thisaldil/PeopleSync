import React, { useState } from "react";
import axios from "axios";

export default function ForgotPasswordModal({ isOpen, onClose }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await axios.post("http://localhost:4000/auth/requestPasswordReset", {
        email,
      });
      setSent(true);
    } catch {
      setError("Failed to send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-lg p-6 w-1/3 shadow-lg">
        <h2 className="text-2xl font-semibold mb-4 text-center">
          Forgot Password
        </h2>
        {error && <div className="text-red-600 mb-3">{error}</div>}
        {!sent ? (
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
                placeholder="Enter your email"
                required
              />
            </div>
            <div className="flex justify-between">
              <button
                type="submit"
                className="brand-gradient text-white px-4 py-2 rounded-[20px]"
                disabled={loading}
              >
                {loading ? "Sending Reset Email..." : "Send Reset Email"}
              </button>
              <button
                type="button"
                className="text-gray-500 hover:underline"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="text-center">
            <p className="mb-4">
              If an account exists for this email, a password reset link has
              been sent.
            </p>
            <button
              type="button"
              className="text-gray-500 hover:underline"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
