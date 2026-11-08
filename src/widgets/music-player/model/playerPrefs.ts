/**
 * Настройки плеера, общие для всех треков: громкость, перемешивание,
 * повтор. В localStorage — это удобство одного устройства.
 */
const KEY = "music.player";

export type RepeatMode = "off" | "all" | "one";

export interface PlayerPrefs {
	volume: number;
	shuffle: boolean;
	repeat: RepeatMode;
}

const DEFAULTS: PlayerPrefs = { volume: 0.8, shuffle: false, repeat: "off" };

export function loadPlayerPrefs(): PlayerPrefs {
	try {
		const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
		return {
			volume:
				typeof raw.volume === "number" && raw.volume >= 0 && raw.volume <= 1
					? raw.volume
					: DEFAULTS.volume,
			shuffle: raw.shuffle === true,
			repeat: ["off", "all", "one"].includes(raw.repeat)
				? raw.repeat
				: DEFAULTS.repeat,
		};
	} catch {
		return DEFAULTS;
	}
}

export function savePlayerPrefs(prefs: PlayerPrefs): void {
	try {
		localStorage.setItem(KEY, JSON.stringify(prefs));
	} catch {
		// приватный режим — настройки проживут до перезагрузки
	}
}
