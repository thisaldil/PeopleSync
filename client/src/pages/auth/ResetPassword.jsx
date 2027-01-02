import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import supabase from "../../supabase";

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    setLoading(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="container mx-auto flex min-h-[100dvh] items-center justify-center px-4 py-8">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg"
      >
        <h1 className="text-2xl font-semibold text-center mb-5">
          Set a new password
        </h1>
        {error && <p className="text-red-600 mb-3">{error}</p>}
        <label htmlFor="new-password" className="block text-gray-700 mb-2">
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full px-3 py-2 border rounded-lg mb-4"
        />
        <button
          type="submit"
          disabled={loading}
          className="brand-gradient text-white px-4 py-2 rounded-[20px] w-full"
        >
          {loading ? "Updating..." : "Update password"}
        </button>
      </form>
    </div>
  );
};

export default ResetPassword;
