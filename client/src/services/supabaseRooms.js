import supabase from "../supabase";

const roomConfig = {
  chats: { membersTable: "chatmembers", memberRoomColumn: "chatid" },
  meetings: { membersTable: "meetingmembers", memberRoomColumn: "meetingid" },
};

export async function createRoom(table, title, createdBy, memberIds) {
  const config = roomConfig[table];
  if (!config) {
    throw new Error(`Unsupported room type: ${table}`);
  }

  const uniqueMemberIds = [...new Set([createdBy, ...memberIds].filter(Boolean))];
  const { data: room, error: roomError } = await supabase
    .from(table)
    .insert({ title, created_by: createdBy })
    .select("id")
    .single();

  if (roomError) {
    throw roomError;
  }

  const { error: membersError } = await supabase
    .from(config.membersTable)
    .insert(
      uniqueMemberIds.map((empid) => ({
        empid,
        [config.memberRoomColumn]: room.id,
      }))
    );

  if (membersError) {
    const { error: cleanupError } = await supabase
      .from(table)
      .delete()
      .eq("id", room.id);
    if (cleanupError) {
      console.error("Could not remove room after member creation failed:", cleanupError);
    }
    throw membersError;
  }

  return room.id;
}

export async function uploadRoomFile(bucket, roomId, file) {
  const safeName = Array.from(file.name)
    .map((character) =>
      character === "/" ||
      character === "\\" ||
      character.charCodeAt(0) < 32
        ? "_"
        : character
    )
    .join("");
  const path = `${roomId}/${crypto.randomUUID()}-${safeName}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) {
    throw error;
  }

  return path;
}

export async function signRoomFile(bucket, path) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 60 * 60);
  if (error) {
    throw error;
  }
  return data.signedUrl;
}
