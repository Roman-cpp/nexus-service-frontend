/** Иконки экранов входа и регистрации. Общий размер и обводку задаёт CSS. */

export function LogoMark() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M3 13V6l5-4 5 4v7H3z" />
			<path d="M6 13V9h4v4" />
		</svg>
	);
}

export function CheckIcon() {
	return (
		<svg viewBox="0 0 12 12" aria-hidden="true">
			<path d="M2 6l3 3 5-5" />
		</svg>
	);
}

export function MailIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<rect x="2" y="4" width="12" height="9" rx="1.5" />
			<path d="M2 5l6 4.5L14 5" />
		</svg>
	);
}

export function LockIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<rect x="3" y="7" width="10" height="7" rx="1.5" />
			<path d="M5 7V5a3 3 0 0 1 6 0v2" />
		</svg>
	);
}

export function UserIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<circle cx="8" cy="5.5" r="2.75" />
			<path d="M2.75 13.5a5.25 5.25 0 0 1 10.5 0" />
		</svg>
	);
}

export function EyeIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<ellipse cx="8" cy="8" rx="6" ry="4" />
			<circle cx="8" cy="8" r="2" />
		</svg>
	);
}

export function EyeOffIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 2l12 12M6.5 6.6A2 2 0 0 0 9.4 9.5" />
			<path d="M4.2 4.3C2.9 5.1 2 6.5 2 8c0 0 2 4 6 4a5.7 5.7 0 0 0 2.8-.8M7 4.1A6 6 0 0 1 14 8s-.5 1.2-1.4 2.2" />
		</svg>
	);
}
