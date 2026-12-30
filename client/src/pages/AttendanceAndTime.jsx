import React, { useState } from 'react'
import PunchInOut from './subPages/PunchInOut'
import MyAttendance from './subPages/MyAttendance'
import AttendanceAnalysis from './subPages/AttendanceAnalysis'

const AttendanceAndTime = () => {

    const [visibleSection, setVisibleSection] = useState('punchinout');

    const handleSectionToggle = (section) => {
        setVisibleSection(visibleSection === section ? null : section);
    };

    return (
        <div className="md:col-span-2 space-y-4 m-10">
            <div className="flex space-x-6 mt-4">
                <button
                    onClick={() => handleSectionToggle('punchinout')}
                    className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'punchinout' ? 'brand-gradient text-white' : ''}`}
                >
                    Punch In / Punch Out
                </button>
                <button
                    onClick={() => handleSectionToggle('attendance')}
                    className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'attendance' ? 'brand-gradient text-white' : ''}`}
                >
                    My Attendance Records
                </button>
                <button
                    onClick={() => handleSectionToggle('analysis')}
                    className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'analysis' ? 'brand-gradient text-white' : ''}`}
                >
                    Attendance Analysis
                </button>
            </div>

            {visibleSection === 'punchinout' && <PunchInOut />}
            {visibleSection === 'attendance' && <MyAttendance />}
            {visibleSection === 'analysis' && <AttendanceAnalysis />}
        </div>
    )
}

export default AttendanceAndTime