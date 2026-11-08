/** Что отдаём в выбор файла: браузер покажет только аудио. */
export const AUDIO_ACCEPT =
	"audio/*,.mp3,.m4a,.aac,.ogg,.oga,.opus,.flac,.wav,.webm";

const AUDIO_EXT = /\.(mp3|m4a|mp4|aac|ogg|oga|opus|flac|wav|webm)$/i;

/** Похоже ли на аудио — по типу или расширению; формат проверит сервер. */
export function isAudioFile(file: File): boolean {
	return file.type.startsWith("audio/") || AUDIO_EXT.test(file.name);
}

/** Название из имени файла: «01 - Artist - Song.mp3» → «Artist - Song». */
export function titleFromFileName(name: string): string {
	return (
		name
			.replace(/\.[^.]+$/, "")
			.replace(/^\d{1,3}[\s._-]+/, "")
			.replace(/_+/g, " ")
			.trim() || name
	);
}
