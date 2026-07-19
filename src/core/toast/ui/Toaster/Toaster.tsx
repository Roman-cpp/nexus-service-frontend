import * as T from "@radix-ui/react-toast";
import { useToastStore } from "../../store/useToastStore";
import s from "./Toaster.module.css";

export function Toaster() {
	const { toasts, remove } = useToastStore();

	return (
		<T.Provider swipeDirection="right">
			{toasts.map((item) => (
				<T.Root
					key={item.id}
					className={`${s.root} ${item.variant ? s[item.variant] : ""}`}
					duration={item.duration ?? 4500}
					onOpenChange={(open) => {
						if (!open) remove(item.id);
					}}
				>
					<div className={s.body}>
						<div className={s.texts}>
							<T.Title className={s.title}>{item.title}</T.Title>
							{item.description && (
								<T.Description className={s.description}>
									{item.description}
								</T.Description>
							)}
						</div>
						<div className={s.actions}>
							{item.action && (
								<T.Action asChild altText={item.action.label}>
									<button
										type="button"
										className={s.actionBtn}
										onClick={item.action.onClick}
									>
										{item.action.label}
									</button>
								</T.Action>
							)}
							<T.Close asChild>
								<button
									type="button"
									className={s.closeBtn}
									aria-label="Закрыть"
								>
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<path d="M4 4l8 8M12 4l-8 8" />
									</svg>
								</button>
							</T.Close>
						</div>
					</div>
				</T.Root>
			))}
			<T.Viewport className={s.viewport} />
		</T.Provider>
	);
}
