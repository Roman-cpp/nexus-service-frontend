import { useEffect, useState } from "react";

function secondsUntil(target: Date | null): number {
	if (!target) return 0;
	return Math.max(0, Math.ceil((target.getTime() - Date.now()) / 1000));
}

/**
 * Сколько секунд осталось до момента, когда бэкенд примет запрос нового кода.
 * Кулдаун считает сервер (auth_codes.created_at) — здесь только обратный
 * отсчёт до присланного им времени, чтобы кнопка «отправить ещё раз» не
 * предлагала заведомо отказной запрос.
 */
export function useResendCountdown(resendAfterAt: Date | null): number {
	const [seconds, setSeconds] = useState(() => secondsUntil(resendAfterAt));

	useEffect(() => {
		setSeconds(secondsUntil(resendAfterAt));
		if (!resendAfterAt) return;

		const timer = setInterval(() => {
			const left = secondsUntil(resendAfterAt);
			setSeconds(left);
			if (left === 0) clearInterval(timer);
		}, 1000);

		return () => clearInterval(timer);
	}, [resendAfterAt]);

	return seconds;
}
