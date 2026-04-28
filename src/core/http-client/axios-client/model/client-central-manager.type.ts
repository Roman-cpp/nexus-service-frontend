interface HttpMeta {
  requestf_id: string;
  timestamp: string;
}

export interface HttpSuccessResponseRaw<T> {
  data: T;
  meta: HttpMeta;
}
