export type RoomStatus = "created" | "idle" | "closed";
export type RoomAccessType = "public";

export interface VoiceRoom {
	id: string;
	name: string;
	description: string;
	maxParticipants: number;
	accessType: RoomAccessType;
	status: RoomStatus;
	/** Есть только для владельца — публичный GET его не отдает. */
	ownerId?: string;
	createdAt: string;
	inviteUrl: string;
}

export interface JoinResult {
	token: string;
	livekitUrl: string;
	identity: string;
}

export interface CreateRoomPayload {
	name: string;
	description?: string;
	maxParticipants?: number;
}
