import { axiosClientNexus } from "@/core/http-client";

export async function deleteCalendarNoteApi(date: string): Promise<void> {
	await axiosClientNexus.delete(`/calendar/notes/${date}`);
}
