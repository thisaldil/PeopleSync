import React, { useState, useEffect } from "react";
import {
  FaPaperPlane,
  FaFileUpload,
  FaFileAlt,
  FaUserCircle,
  FaTrash,
} from "react-icons/fa";
import ProfilePicture from "../../components/subComponents/ProfilePicture";
import supabase from "../../supabase";
import {
  createRoom,
  signRoomFile,
  uploadRoomFile,
} from "../../services/supabaseRooms";
import MeetingssModel from "./MeetingssModel.jsx";
import axios from "axios";

const Communication = () => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [role, setRole] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [meetingMembers, setMeetingMembers] = useState([]);
  const [currentMeetingId, setCurrentMeetingId] = useState(null);
  const [isMeetingssModelOpen, setIsMeetingssModelOpen] = useState(false);

  useEffect(() => {
    const empId = localStorage.getItem("empId");
    if (empId) {
      fetch(`http://localhost:4000/employees/getEmployee/${empId}`)
        .then((response) => response.json())
        .then((data) => {
          if (data.empId && data.role) {
            setSelectedUser(data.empId);
            setRole(data.role);
          }
        });
    }
  }, []);

  useEffect(() => {
    if (!selectedUser) return undefined;

    let active = true;
    const loadMeetings = async () => {
      const { data: memberships, error: membershipError } = await supabase
        .from("meetingmembers")
        .select("meetingid")
        .eq("empid", selectedUser);
      if (membershipError) throw membershipError;

      const meetingIds = memberships.map((member) => member.meetingid);
      if (meetingIds.length === 0) {
        if (active) {
          setMeetings([]);
          setCurrentMeetingId(null);
        }
        return;
      }

      const { data, error } = await supabase
        .from("meetings")
        .select("id, title, created_at")
        .in("id", meetingIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!active) return;

      const loadedMeetings = data.map((meeting) => ({
        meetingId: meeting.id,
        title: meeting.title,
        timestamp: new Date(meeting.created_at).getTime(),
      }));
      setMeetings(loadedMeetings);
      if (!loadedMeetings.some((meeting) => meeting.meetingId === currentMeetingId)) {
        setCurrentMeetingId(loadedMeetings[0]?.meetingId || null);
      }
    };

    loadMeetings().catch((error) => console.error("Error loading meetings:", error));
    const channel = supabase
      .channel(`meeting-list:${selectedUser}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meetingmembers", filter: `empid=eq.${selectedUser}` },
        () => loadMeetings().catch((error) => console.error("Error refreshing meetings:", error))
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meetings" },
        () => loadMeetings().catch((error) => console.error("Error refreshing meetings:", error))
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentMeetingId, selectedUser]);

  useEffect(() => {
    if (!currentMeetingId) {
      setMessages([]);
      setMeetingMembers([]);
      return undefined;
    }

    let active = true;
    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("meeting_messages")
        .select("id, sender_emp_id, sender_role, content, file_url, file_name, created_at")
        .eq("meeting_id", currentMeetingId)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const loadedMessages = await Promise.all(
        data.map(async (row) => ({
          messageId: row.id,
          sender: row.sender_emp_id,
          role: row.sender_role || "",
          content: row.content || "",
          fileURL: row.file_url
            ? await signRoomFile("meeting-files", row.file_url)
            : null,
          fileName: row.file_name,
          timestamp: new Date(row.created_at).getTime(),
        }))
      );
      if (active) setMessages(loadedMessages);
    };
    const fetchMeetingMembers = async () => {
      const response = await axios.get(
        `http://localhost:4000/admin/getAllMMembers/${currentMeetingId}`
      );
      if (active) setMeetingMembers(response.data);
    };

    loadMessages().catch((error) => console.error("Error loading meeting messages:", error));
    fetchMeetingMembers().catch((error) => console.error("Error fetching meeting members:", error));
    const channel = supabase
      .channel(`meeting-messages:${currentMeetingId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meeting_messages", filter: `meeting_id=eq.${currentMeetingId}` },
        () => loadMessages().catch((error) => console.error("Error refreshing meeting messages:", error))
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentMeetingId]);

  const handleSendMessage = async () => {
    if (message.trim() || file) {
      if (file && file.size > 5 * 1024 * 1024) {
        return;
      }

      try {
        if (!currentMeetingId) throw new Error("Select a meeting before sending a message.");
        const filePath = file
          ? await uploadRoomFile("meeting-files", currentMeetingId, file)
          : null;
        const { error } = await supabase.from("meeting_messages").insert({
          meeting_id: currentMeetingId,
          sender_emp_id: selectedUser,
          content: message.trim() || null,
          file_url: filePath,
          file_name: file?.name || null,
        });
        if (error) {
          if (filePath) {
            const { error: cleanupError } = await supabase.storage
              .from("meeting-files")
              .remove([filePath]);
            if (cleanupError) console.error("Could not remove unused meeting upload:", cleanupError);
          }
          throw error;
        }
        setMessage("");
        setFile(null);
        setFileName("");
      } catch (e) {
        console.error("Error sending message:", e);
      }
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setFileName(selectedFile.name);
    }
  };

  const handleNewMeeting = () => {
    setIsMeetingssModelOpen(true);
  };

  const handleModalClose = () => {
    setIsMeetingssModelOpen(false);
  };

  const handleCreateMeetingWithMembers = async ({ title, memberIds }) => {
    try {
      const meetingId = await createRoom("meetings", title, selectedUser, memberIds);
      setCurrentMeetingId(meetingId);
      setMessages([]);
      setIsMeetingssModelOpen(false);
    } catch (error) {
      console.error("Error creating meeting:", error);
    }
  };

  const handleDelete = async (meetingId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to remove this meeting?"
    );

    if (confirmDelete) {
      try {
        const { error } = await supabase
          .from("meetings")
          .delete()
          .eq("id", meetingId);
        if (error) throw error;
        setMeetings((current) =>
          current.filter((meeting) => meeting.meetingId !== meetingId)
        );
        if (currentMeetingId === meetingId) setCurrentMeetingId(null);
      } catch (error) {
        console.error("Error removing meeting: ", error);
        alert("Error removing meeting");
      }
    }
  };

  return (
    <div className="p-6 px-20 bg-white rounded-lg shadow-md flex m-5 mb-0 pb-8 h-full">
      <div className="w-1/4 p-4 border-r-2">
        <h1 className="text-2xl font-semibold mb-4">Meetings</h1>
        <button
          onClick={handleNewMeeting}
          disabled={role === "Employee"}
          className={`w-full ${
            role === "Employee"
              ? "bg-orange-300 cursor-not-allowed"
              : "bg-orange-500 hover:bg-orange-600"
          } text-white p-2 rounded-lg mb-4`}
        >
          New Meeting
        </button>
        <div className="space-y-4">
          {meetings.map((meeting) => (
            <div
              key={meeting.meetingId}
              onClick={() => setCurrentMeetingId(meeting.meetingId)}
              className={`flex justify-between cursor-pointer p-2 px-3 rounded-lg hover:bg-gray-300 ${
                currentMeetingId === meeting.meetingId
                  ? "bg-gray-300"
                  : "bg-gray-100"
              }`}
            >
              <span>{meeting.title || meeting.meetingId}</span>
              <button onClick={() => handleDelete(meeting.meetingId)}>
                <FaTrash
                  className={`my-auto ${
                    role === "Employee"
                      ? "hidden"
                      : "text-orange-500 hover:text-orange-600"
                  }`}
                  size={16}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="flex-1 p-6">
        <div
          className="flex-1 overflow-y-auto h-full"
          style={{ maxHeight: "calc(100vh - 200px)" }}
        >
          <div className="flex justify-between mb-4">
            <select
              defaultValue=""
              className="border rounded-lg px-4 py-2 w-1/3"
            >
              <option value="">Meeting Members</option>
              {[...new Set(meetingMembers)]
                .sort((a, b) => a.name.localeCompare(b.name)) // Sort by name
                .map(({ empId, name }) => (
                  <option key={empId} value={empId}>
                    {name} ({empId})
                  </option>
                ))}
            </select>
          </div>
          <div className="space-y-4">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col ${
                  msg.sender === selectedUser ? "items-end" : "items-start"
                }`}
              >
                <div className="flex items-center space-x-2 mx-2">
                  <div className="bg-gray-300 rounded-full w-10">
                    {msg.sender === selectedUser ? (
                      <ProfilePicture />
                    ) : (
                      <FaUserCircle className="text-gray-400 w-full h-full" />
                    )}
                  </div>
                  <span className="font-bold">{msg.role}</span>
                  <span className="text-xs text-gray-500">
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="bg-gray-100 p-3 rounded-lg shadow-sm my-3 mx-2">
                  <p>{msg.content}</p>
                  {msg.fileURL && (
                    <a
                      href={msg.fileURL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 flex items-center gap-2"
                    >
                      <FaFileAlt />
                      <span>{msg.fileName}</span>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="file"
            id="file"
            onChange={handleFileChange}
            className="hidden"
          />
          <label
            htmlFor="file"
            className="bg-gray-200 p-2 rounded-lg cursor-pointer flex items-center gap-2 hover:bg-gray-300"
          >
            <FaFileUpload />
            <span>{fileName || "Upload File"}</span>
          </label>
          <input
            type="text"
            placeholder="Type your message..."
            className="flex-1 border rounded-lg px-4 py-2"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            onClick={handleSendMessage}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 flex items-center gap-2"
          >
            <FaPaperPlane />
            <span>Send</span>
          </button>
        </div>
      </div>
      {isMeetingssModelOpen && (
        <MeetingssModel
          onClose={handleModalClose}
          onSave={handleCreateMeetingWithMembers}
        />
      )}
    </div>
  );
};

export default Communication;
