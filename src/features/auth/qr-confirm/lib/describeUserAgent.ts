// Порядок важен: Edge, Opera и Яндекс Браузер тоже пишут «Chrome/» в
// User-Agent, а Chrome — «Safari/». Первым совпадением должен быть самый
// узкий признак.
const BROWSERS: [RegExp, string][] = [
	[/YaBrowser\//, "Яндекс Браузер"],
	[/Edg(e|A|iOS)?\//, "Edge"],
	[/OPR\/|Opera/, "Opera"],
	[/Firefox\/|FxiOS\//, "Firefox"],
	[/Chrome\/|CriOS\//, "Chrome"],
	[/Safari\//, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
	[/Windows/, "Windows"],
	[/Android/, "Android"],
	[/iPhone|iPad|iPod/, "iOS"],
	[/Mac OS X|Macintosh/, "macOS"],
	[/CrOS/, "ChromeOS"],
	[/Linux/, "Linux"],
];

/**
 * Короткое имя браузера и системы — «Chrome · Windows». Полная строка
 * User-Agent на телефоне нечитаема, а пользователю нужно лишь узнать свой
 * компьютер.
 */
export function describeUserAgent(userAgent: string): string {
	const browser = BROWSERS.find(([re]) => re.test(userAgent))?.[1];
	const system = SYSTEMS.find(([re]) => re.test(userAgent))?.[1];

	const parts = [browser, system].filter(Boolean);
	return parts.length > 0 ? parts.join(" · ") : "Неизвестное устройство";
}
