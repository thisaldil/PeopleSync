import React, { useEffect, useState, useRef } from "react";
import { FaAngleDown, FaBars } from "react-icons/fa";
import { Link, useLocation } from "react-router-dom";
import Support from "../pages/profileComponents/Support";
import axios from "axios";
import ProfilePicture from "./subComponents/ProfilePicture";
import ReminderIcon from "./subComponents/ReminderIcon";
import MessageIcon from "./subComponents/MessageIcon";
import supabase from "../supabase";

const Header = ({ onMenuClick }) => {
  const location = useLocation();
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [empName, setEmpName] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const fetchName = async () => {
      const empId = localStorage.getItem("empId");

      if (!empId) {
        console.error("Employee Id is not found in localStorage");
        return;
      }

      try {
        const response = await axios.get(
          `http://localhost:4000/employees/getPersonalDetails/${empId}`
        );
        setEmpName(response.data);
      } catch (err) {
        console.log("Error fetching employee name:", err);
      }
    };

    fetchName();
  }, []);

  const getPageTitle = () => {
    switch (location.pathname) {
      case "/dashboard":
        return "Dashboard";
      case "/profile":
        return "Profile";
      case "/payroll":
        return "Payroll";
      case "/registration":
        return "Registration";
      case "/leave":
        return "Leave & Attendance";
      case "/attendance":
        return "Attendance & Time";
      case "/learn":
        return "Learning & Development";
      case "/offers":
        return "Offers";
      case "/onboarding":
        return "Onboarding";
      case "/team-management":
        return "Team Management";
      case "/reporting":
        return "Reporting";
      case "/communication":
        return "Communication Tool";
      case "/performance-management":
        return "Performance Management";
      case "/resource-allocation":
        return "Resource Allocation";
      case "/reporting-analytics":
        return "Reports & Analytics";
      case "/conflict-resolution":
        return "Conflict Resolution";
      case "/training-oversight":
        return "Training Oversight";
      case "/strategic-planning":
        return "Strategic Planning";
      case "/performance-dashboards":
        return "Performance Dashboards";
      case "/succession-planning":
        return "Succession Planning";
      case "/budgeting":
        return "Budgeting";
      case "/compliance-tracking":
        return "Compliance Tracking";
      case "/expences":
        return "Expenses";
      case "/profits":
        return "Profits";
      case "/Revenue":
        return "Revenue";
      case "/executive-dashboard":
        return "Executive Dashboard";
      case "/strategic-insights":
        return "Strategic Insights";
      case "/talent-management":
        return "Talent Management";
      case "/culture-engagement":
        return "Culture & Engagement";
      case "/decision-support":
        return "Decision Support";
      case "/reminders":
        return "Reminders";
      case "/supervisor":
        return "Supervisor Dashboard";
      default:
        return "Dashboard";
    }
  };

  const closeModal = () => setShowSupportModal(false);

  const handleLogout = async () => {
    const confirm = window.confirm("Are you sure you want to log out?");
    if (confirm) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Unable to sign out:", error);
        return;
      }
      localStorage.removeItem("authToken");
      localStorage.removeItem("empId");
      localStorage.removeItem("email");
      localStorage.removeItem("role");

      window.location.href = "/";
    }
  };

  const toggleDropdown = () => setIsDropdownOpen(!isDropdownOpen);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDropdownOpen]);

  return (
    <div className="header z-30 flex min-h-14 w-full items-center gap-2 px-3 py-2 text-white brand-gradient sm:gap-4 sm:px-4">
      <button
        type="button"
        aria-label="Open navigation"
        onClick={onMenuClick}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white lg:hidden"
      >
        <FaBars size={20} />
      </button>
      <div className="min-w-0 flex-1 truncate text-sm font-medium sm:text-base">
        {getPageTitle()}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
        <ReminderIcon />
        <MessageIcon />
      </div>

      <div
        ref={dropdownRef}
        className="group relative flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white p-1.5 backdrop-blur-lg sm:gap-2 sm:px-3 sm:py-2"
        onClick={toggleDropdown}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full sm:h-10 sm:w-10">
          <ProfilePicture />
        </div>
        <span className="hidden max-w-32 truncate text-white sm:inline">
          {empName.name}
        </span>
        <FaAngleDown
          className="text-white hover:text-cyan-200"
          size={16}
        />

        {isDropdownOpen && (
          <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg backdrop-blur-md">
            <ul className="py-2">
              <Link to="/profile">
                <li className="px-4 py-2 hover:bg-cyan-50 cursor-pointer">
                  Profile
                </li>
              </Link>
              <li
                onClick={handleLogout}
                className="px-4 py-2 hover:bg-cyan-50 cursor-pointer"
              >
                Logout
              </li>
              <li
                onClick={() => setShowSupportModal(true)}
                className="px-4 py-2 hover:bg-cyan-50 cursor-pointer"
              >
                Support
              </li>
            </ul>
          </div>
        )}
      </div>

      {showSupportModal && <Support onClose={closeModal} />}
    </div>
  );
};

export default Header;