import type { CodeChallenge } from "../../model/auth.type";
import type { User, UserRole } from "../../model/user.type";

export interface UserPayload {
	id: string;
	email: string;
	first_name: string;
	last_name: string;
	patronymic: string | null;
	two_factor_enabled: boolean;
	role: UserRole;
}

export interface ChallengePayload {
	expires_at: string;
	resend_after_at: string;
}

// Один маппер на все ответы auth-сервиса: раньше каждая api-функция
// раскладывала snake_case руками, и новое поле приходилось дописывать
// в каждую из них.
export function mapUser(payload: UserPayload): User {
	return {
		id: payload.id,
		email: payload.email,
		firstName: payload.first_name,
		lastName: payload.last_name,
		patronymic: payload.patronymic,
		twoFactorEnabled: payload.two_factor_enabled,
		role: payload.role,
	};
}

export function mapChallenge(payload: ChallengePayload): CodeChallenge {
	return {
		expiresAt: new Date(payload.expires_at),
		resendAfterAt: new Date(payload.resend_after_at),
	};
}
