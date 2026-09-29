import type { User } from "./user.type";

/**
 * Срок жизни выданного кода подтверждения. Сам код приходит только письмом —
 * здесь лишь то, что нужно интерфейсу: когда он протухнет и когда можно
 * запросить следующий.
 */
export interface CodeChallenge {
	expiresAt: Date;
	resendAfterAt: Date;
}

/**
 * Результат входа. Размеченное объединение, а не флаг с опциональным
 * пользователем: до ввода второго фактора данных пользователя нет вовсе,
 * и типы не должны делать вид, что они могут быть.
 */
export type LoginOutcome =
	| { mfaRequired: false; user: User }
	| { mfaRequired: true; challenge: CodeChallenge };

/**
 * Этап заявки на вход по QR-коду, как его видит компьютер. Приходит в потоке
 * /auth/qr/events; approved, rejected и expired — окончательные.
 */
export type QrLoginStatus =
	| "pending"
	| "scanned"
	| "approved"
	| "rejected"
	| "expired";

/** Заявка, заведённая компьютером: id уходит в QR, секрет — в httpOnly-куку. */
export interface QrLoginTicket {
	id: string;
	expiresAt: Date;
}

/**
 * Кто просит вход — показывается на телефоне перед подтверждением. По этим
 * данным пользователь отличает свой компьютер от чужого, подсунувшего ему QR.
 */
export interface QrLoginRequester {
	ip: string;
	userAgent: string;
	createdAt: Date;
	expiresAt: Date;
}
