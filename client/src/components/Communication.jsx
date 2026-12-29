import React, { useState, useEffect } from "react";
import {
  FaPaperPlane,
  FaFileUpload,
  FaFileAlt,
  FaUserCircle,
  FaTrash,
} from "react-icons/fa";
import ProfilePicture from "./subComponents/ProfilePicture";
import supabase from "../supabase";
import {
  createRoom,
  signRoomFile,
  uploadRoomFile,
} from "../services/supabaseRooms";
import ChatMembersModel from "../pages/TeamLeaderPages/ChatMembersModel";
import axios from "axios";

const Communication = () => {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [selectedUser, setSelectedUser] = useState("");
  const [role, setRole] = useState("");
  const [chats, setChats] = useState([]);
  const [chatMembers, setChatMembers] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [isChatMembersModalOpen, setIsChatMembersModalOpen] = useState(false);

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
    const loadChats = async () => {
      const { data: memberships, error: membershipError } = await supabase
        .from("chatmembers")
        .select("chatid")
        .eq("empid", selectedUser);
      if (membershipError) throw membershipError;

      const chatIds = memberships.map((member) => member.chatid);
      if (chatIds.length === 0) {
        if (active) {
          setChats([]);
          setCurrentChatId(null);
        }
        return;
      }

      const { data, error } = await supabase
        .from("chats")
        .select("id, title, created_at")
        .in("id", chatIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      if (!active) return;

      const loadedChats = data.map((chat) => ({
        chatId: chat.id,
        title: chat.title,
        timestamp: new Date(chat.created_at).getTime(),
      }));
      setChats(loadedChats);
      if (!loadedChats.some((chat) => chat.chatId === currentChatId)) {
        setCurrentChatId(loadedChats[0]?.chatId || null);
      }
    };

    loadChats().catch((error) => console.error("Error loading chats:", error));
    const channel = supabase
      .channel(`chat-list:${selectedUser}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chatmembers", filter: `empid=eq.${selectedUser}` },
        () => loadChats().catch((error) => console.error("Error refreshing chats:", error))
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chats" },
        () => loadChats().catch((error) => console.error("Error refreshing chats:", error))
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentChatId, selectedUser]);

  useEffect(() => {
    if (!currentChatId) {
      setMessages([]);
      setChatMembers([]);
      return undefined;
    }

    let active = true;
    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("id, sender_emp_id, sender_role, content, file_url, file_name, created_at")
        .eq("chat_id", currentChatId)
        .order("created_at", { ascending: true });
      if (error) throw error;

      const loadedMessages = await Promise.all(
        data.map(async (row) => ({
          messageId: row.id,
          sender: row.sender_emp_id,
          role: row.sender_role || "",
          content: row.content || "",
          fileURL: row.file_url
            ? await signRoomFile("chat-files", row.file_url)
            : null,
          fileName: row.file_name,
          timestamp: new Date(row.created_at).getTime(),
        }))
      );
      if (active) setMessages(loadedMessages);
    };
    const fetchChatMembers = async () => {
      const response = await axios.get(
        `http://localhost:4000/admin/getAllMembers/${currentChatId}`
      );
      if (active) setChatMembers(response.data);
    };

    loadMessages().catch((error) => console.error("Error loading messages:", error));
    fetchChatMembers().catch((error) => console.error("Error fetching chat members:", error));
    const channel = supabase
      .channel(`chat-messages:${currentChatId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_messages", filter: `chat_id=eq.${currentChatId}` },
        () => loadMessages().catch((error) => console.error("Error refreshing messages:", error))
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [currentChatId]);

  const handleSendMessage = async () => {
    if (message.trim() || file) {
      if (file && file.size > 5 * 1024 * 1024) {
        return;
      }

      try {
        if (!currentChatId) throw new Error("Select a chat before sending a message.");
        const filePath = file
          ? await uploadRoomFile("chat-files", currentChatId, file)
          : null;
        const { error } = await supabase.from("chat_messages").insert({
          chat_id: currentChatId,
          sender_emp_id: selectedUser,
          content: message.trim() || null,
          file_url: filePath,
          file_name: file?.name || null,
        });
        if (error) {
          if (filePath) {
            const { error: cleanupError } = await supabase.storage
              .from("chat-files")
              .remove([filePath]);
            if (cleanupError) console.error("Could not remove unused chat upload:", cleanupError);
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

  const handleNewChat = () => {
    setIsChatMembersModalOpen(true);
  };

  const handleModalClose = () => {
    setIsChatMembersModalOpen(false);
  };

  const handleCreateChatWithMembers = async ({ title, memberIds }) => {
    try {
      const chatId = await createRoom("chats", title, selectedUser, memberIds);
      setCurrentChatId(chatId);
      setMessages([]);
      setIsChatMembersModalOpen(false);
    } catch (error) {
      console.error("Error creating chat:", error);
    }
  };

  const handleDelete = async (chatId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this chat?"
    );

    if (confirmDelete) {
      try {
        const { error } = await supabase.from("chats").delete().eq("id", chatId);
        if (error) throw error;
        setChats((current) => current.filter((chat) => chat.chatId !== chatId));
        if (currentChatId === chatId) setCurrentChatId(null);
      } catch (error) {
        console.error("Error deleting chat: ", error);
        alert("Error deleting chat");
      }
    }
  };

  return (
    <div className="p-6 px-20 bg-white rounded-lg shadow-md flex m-5 mb-0 pb-8 h-full">
      <div className="w-1/4 p-4 border-r-2">
        <h1 className="text-2xl font-semibold mb-4">Team Group Chat</h1>
        <button
          onClick={handleNewChat}
          disabled={role === "Employee"}
          className={`w-full ${
            role === "Employee"
              ? "bg-orange-300 cursor-not-allowed"
              : "bg-orange-500 hover:bg-orange-600"
          } text-white p-2 rounded-lg mb-4`}
        >
          New Chat
        </button>
        <div className="space-y-4">
          {chats.map((chat) => (
            <div
              key={chat.chatId}
              onClick={() => setCurrentChatId(chat.chatId)}
              className={`flex justify-between cursor-pointer p-2 px-3 rounded-lg hover:bg-gray-300 ${
                currentChatId === chat.chatId ? "bg-gray-300" : "bg-gray-100"
              }`}
            >
              <span>{chat.title || chat.chatId}</span>
              <button onClick={() => handleDelete(chat.chatId)}>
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
              <option value="">Chat Members</option>
              {[...new Set(chatMembers)]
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
      {isChatMembersModalOpen && (
        <ChatMembersModel
          onClose={handleModalClose}
          onSave={handleCreateChatWithMembers}
        />
      )}
    </div>
  );
};

export default Communication;
