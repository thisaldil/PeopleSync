import React, { useState } from "react";
import Payslip from "./subPages/Payslip";
import PayRollAssitance from "./subPages/PayRollAssitance";
import SalaryAdvanceLoanRequest from "./subPages/SalaryAdvanceLoanRequest";
import MyFinancialRequests from "./subPages/MyFinancialRequests";
import TaxCalculator from "./TaxCalculator";

const Payroll = () => {
  const [visibleSection, setVisibleSection] = useState("payslip");

  const handleSectionToggle = (section) => {
    setVisibleSection(visibleSection === section ? null : section);
  };

  return (
    <div className="md:col-span-2 space-y-4 m-10">
      <div className="flex space-x-6 mt-4">
        <button
          onClick={() => handleSectionToggle("payslip")}
          className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${
            visibleSection === "payslip" ? "brand-gradient text-white" : ""
          }`}
        >
          Payslip
        </button>
        <button
          onClick={() => handleSectionToggle("payrollAssitance")}
          className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${
            visibleSection === "payrollAssitance"
              ? "brand-gradient text-white"
              : ""
          }`}
        >
          Payroll Assitance
        </button>
        <button
          onClick={() => handleSectionToggle("salaryandloan")}
          className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${
            visibleSection === "salaryandloan" ? "brand-gradient text-white" : ""
          }`}
        >
          Request Salary Advance / Loan
        </button>
        <button
          onClick={() => handleSectionToggle("finacialrequest")}
          className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${
            visibleSection === "finacialrequest"
              ? "brand-gradient text-white"
              : ""
          }`}
        >
          My Financial Requests
        </button>
        <button
          onClick={() => handleSectionToggle("taxcalculator")}
          className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${
            visibleSection === "taxcalculator" ? "brand-gradient text-white" : ""
          }`}
        >
          Tax Calculator
        </button>
      </div>

      {visibleSection === "payslip" && <Payslip />}
      {visibleSection === "payrollAssitance" && <PayRollAssitance />}
      {visibleSection === "salaryandloan" && <SalaryAdvanceLoanRequest />}
      {visibleSection === "finacialrequest" && <MyFinancialRequests />}
      {visibleSection === "taxcalculator" && <TaxCalculator />}
    </div>
  );
};

export default Payroll;
