import { useFileshareObjectUrlStore } from "./useFileshareObjectUrlStore";

interface UseFileshareImageStoreParams {
	/** `null`/`undefined` — запрос не выполняется */
	token?: string | null;
}

/**
 * Object URL для `<img src>`. Тип не подменяем: `<img>` определяет формат по
 * содержимому, поэтому пустой или неточный content-type ему не мешает.
 */
export const useFileshareImageStore = ({
	token,
}: UseFileshareImageStoreParams = {}) => {
	const { url, isLoading, isError } = useFileshareObjectUrlStore({ token });

	return {
		imageUrl: url,
		isImageLoading: isLoading,
		isImageError: isError,
	};
};
