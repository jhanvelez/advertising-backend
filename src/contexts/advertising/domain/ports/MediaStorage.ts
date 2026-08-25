export interface StoredMediaFile {
  storageKey: string;
  sizeBytes: number;
  checksumSha256: string;
}

export interface MediaByteRange {
  start: number;
  end: number;
}

export interface MediaContent {
  stream: ReadableStream<Uint8Array>;
  /** Tamano total del archivo en disco. */
  totalBytes: number;
  /** Bytes incluidos en esta respuesta (difiere si es una peticion Range). */
  contentLength: number;
  range: MediaByteRange | null;
}

export interface StoreMediaInput {
  content: ReadableStream<Uint8Array>;
  originalName: string;
  mimeType: string;
  maxBytes: number;
}

/**
 * Puerto de almacenamiento binario. El adaptador actual escribe en disco
 * (volumen `./storage`), pero puede sustituirse por S3 sin tocar el dominio.
 */
export interface MediaStorage {
  store(input: StoreMediaInput): Promise<StoredMediaFile>;
  read(storageKey: string, range?: { start: number; end?: number }): Promise<MediaContent>;
  remove(storageKey: string): Promise<void>;
}
