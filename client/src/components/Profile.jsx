import React, { useEffect, useState } from 'react';
import axios from 'axios';
import AccountSecurity from '../pages/profileComponents/AccountSecurity';
import PersonalDetails from '../pages/profileComponents/PersonalDetails';
import WorkInformation from '../pages/profileComponents/WorkInformation';
import Resume from '../pages/profileComponents/Resume';
import { FaCamera } from 'react-icons/fa';
import ProfilePicture from './subComponents/ProfilePicture';

const Profile = () => {
    const [visibleSection, setVisibleSection] = useState('account');
    const [isHovered, setIsHovered] = useState(false);
    const [workDetails, setWorkDetails] = useState({});
    const [personalDetails, setPersonalDetails] = useState({});
    const [shouldFetchAvatar, setShouldFetchAvatar] = useState(false);
    const empId = localStorage.getItem("empId");

    useEffect(() => {
        const fetchData = async () => {
            try {
                const personalResponse = await axios.get(`http://localhost:4000/employees/getPersonalDetails/${empId}`);
                setPersonalDetails(personalResponse.data);
                const workResponse = await axios.get(`http://localhost:4000/employees/getWorkDetails/${empId}`);
                setWorkDetails(workResponse.data);
            } catch (err) {
                console.log("Error fetching data:", err);
            }
        };

        fetchData();
    }, [empId, shouldFetchAvatar]);

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            const formData = new FormData();
            formData.append('profilePic', file);

            try {
                await axios.post(`http://localhost:4000/employees/uploadProfileImage/${empId}`, formData, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
                setShouldFetchAvatar((current) => !current);
            } catch (err) {
                console.log('Error uploading profile image:', err);
            }
        }
    };

    const handleSectionToggle = (section) => {
        setVisibleSection(visibleSection === section ? null : section);
    };

    return (
        <div className="p-6 h-auto">
            <div className="bg-white rounded-lg shadow-lg p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                <div className="space-y-6">
                    <div
                        className="flex justify-center mt-8 relative"
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                    >
                        <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-cyan-600 flex items-center justify-center">
                            <div className="w-full h-full items-center justify-center">
                                <ProfilePicture refreshKey={shouldFetchAvatar} />
                            </div>
                            {isHovered && (
                                <label className="absolute inset-0 flex items-center justify-center cursor-pointer">
                                    <span className="bg-white rounded-full p-2 shadow-lg bg-opacity-50">
                                        <FaCamera />
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="hidden"
                                    />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 pl-5">
                        <div>
                            <h2 className="text-2xl font-semibold text-gray-700">{personalDetails.name}</h2>
                            <p className="text-lg text-gray-500">{workDetails.designation}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Supervisor</p>
                            <p className="text-lg text-gray-700">{workDetails.supervisor}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Work Email</p>
                            <p className="text-lg text-gray-700">{workDetails.workEmail}</p>
                        </div>
                        <div>
                            <p className="text-sm text-gray-400">Work Phone</p>
                            <p className="text-lg text-gray-700">{workDetails.workPhone}</p>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-2 space-y-4">
                    <div className="flex space-x-6 mt-4">
                        <button
                            onClick={() => handleSectionToggle('account')}
                            className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'account' ? 'brand-gradient text-white' : ''}`}
                        >
                            Account Security
                        </button>
                        <button
                            onClick={() => handleSectionToggle('work')}
                            className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'work' ? 'brand-gradient text-white' : ''}`}
                        >
                            Work Information
                        </button>
                        <button
                            onClick={() => handleSectionToggle('resume')}
                            className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'resume' ? 'brand-gradient text-white' : ''}`}
                        >
                            Resume
                        </button>
                        <button
                            onClick={() => handleSectionToggle('personal')}
                            className={`py-2 px-4 border border-cyan-600 rounded-full text-cyan-700 brand-gradient-hover hover:text-white transition-all ${visibleSection === 'personal' ? 'brand-gradient text-white' : ''}`}
                        >
                            Personal Details
                        </button>
                    </div>

                    {visibleSection === 'account' && <AccountSecurity />}
                    {visibleSection === 'personal' && <PersonalDetails />}
                    {visibleSection === 'work' && <WorkInformation />}
                    {visibleSection === 'resume' && <Resume />}
                </div>
            </div>
        </div>
    );
};

export default Profile;
