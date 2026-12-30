import React, { useState } from 'react';
import axios from 'axios';
import supabase from "../../supabase";

const AccountSecurity = () => {
    const [editable, setEditable] = useState(false);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState(null);
    const empId = localStorage.getItem("empId");

    // Password validation logic
    const validatePassword = (password) => {
        const regex = /^(?=.*[A-Z])(?=.*[!@#$%^&*])(?=.*[0-9]).{8,}$/;
        return regex.test(password);
    };

    const handleChange = (e) => {
        switch (e.target.name) {
            case 'currentPassword':
                setCurrentPassword(e.target.value);
                break;
            case 'newPassword':
                setNewPassword(e.target.value);
                break;
            case 'confirmPassword':
                setConfirmPassword(e.target.value);
                break;
            default:
                break;
        }
    };

    const handleEditPassword = () => {
        setError(null);
        setEditable(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        if (!validatePassword(newPassword)) {
            setError("Password must be at least 8 characters long, contain one uppercase letter, one number, and one special character.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match!");
            return;
        }

        try {
            const validation = await axios.post(
                `http://localhost:4000/admin/validatePassword/${empId}`,
                { password: currentPassword }
            );
            if (validation.status !== 200) throw new Error("Current password is incorrect");

            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword,
            });
            if (updateError) throw updateError;

            setEditable(false);
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            alert("Password updated successfully");
        } catch (error) {
            setError("Failed to reset password. Please try again.");
            console.log("Error resetting password:", error);
        }
    };

    return (
        <div className="mt-4 bg-[#eaeaea] p-6 rounded-lg">
            <h3 className="text-lg">Password Management</h3>
            {editable ? (
                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    {error && <div className="text-red-600">{error}</div>}
                    <div>
                        <label className="block text-sm">Current Password</label>
                        <input
                            type="password"
                            name="currentPassword"
                            value={currentPassword}
                            onChange={handleChange}
                            className="mt-1 block w-full border-none rounded-md p-2"
                            placeholder="Enter your current password"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm">New Password</label>
                        <input
                            type="password"
                            name="newPassword"
                            value={newPassword}
                            onChange={handleChange}
                            className="mt-1 block w-full border-none rounded-md p-2"
                            placeholder="Enter your new password"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm">Confirm New Password</label>
                        <input
                            type="password"
                            name="confirmPassword"
                            value={confirmPassword}
                            onChange={handleChange}
                            className="mt-1 block w-full border-none rounded-md p-2"
                            placeholder="Confirm your new password"
                            required
                        />
                    </div>
                    <div className="flex justify-start space-x-2 mt-4">
                        <button type="submit" className="brand-gradient brand-gradient-hover text-white px-4 py-2 rounded-[20px]">
                            Submit
                        </button>
                        <button type="button" onClick={() => setEditable(false)} className="text-gray-500 hover:underline">
                            Cancel
                        </button>
                    </div>
                </form>
            ) : (
                <div>
                    {error && <div className="text-red-600">{error}</div>}
                    <button onClick={handleEditPassword} className="mt-5 brand-gradient brand-gradient-hover text-white px-4 py-2 rounded-[20px]">
                        Change Password
                    </button>
                </div>
            )}
        </div>
    );
};

export default AccountSecurity;