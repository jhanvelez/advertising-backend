import { MediaController } from '@/src/contexts/advertising/infrastructure/http/MediaController';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';

/** POST /api/v1/media - sube una imagen o un video. */
export const POST = withApiHandler((request) => MediaController.upload(request));
