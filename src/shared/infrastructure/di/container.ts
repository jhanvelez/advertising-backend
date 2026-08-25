import { getConfig, type AppConfig } from '@/src/shared/infrastructure/config/env';
import { UuidGenerator } from '@/src/shared/infrastructure/id/UuidGenerator';
import { ConsoleLogger } from '@/src/shared/infrastructure/logging/ConsoleLogger';
import { SystemClock } from '@/src/shared/infrastructure/time/SystemClock';

import { AuthenticateAccessToken } from '@/src/contexts/iam/application/auth/AuthenticateAccessToken';
import { LoginUser } from '@/src/contexts/iam/application/auth/LoginUser';
import { LogoutSession } from '@/src/contexts/iam/application/auth/LogoutSession';
import { RefreshSession } from '@/src/contexts/iam/application/auth/RefreshSession';
import { RegisterFirstAdmin } from '@/src/contexts/iam/application/auth/RegisterFirstAdmin';
import { SessionIssuer } from '@/src/contexts/iam/application/auth/SessionIssuer';
import { ChangeUserPassword } from '@/src/contexts/iam/application/users/ChangeUserPassword';
import { CreateUser } from '@/src/contexts/iam/application/users/CreateUser';
import { DeleteUser } from '@/src/contexts/iam/application/users/DeleteUser';
import { FindUser } from '@/src/contexts/iam/application/users/FindUser';
import { ListUsers } from '@/src/contexts/iam/application/users/ListUsers';
import { UpdateUser } from '@/src/contexts/iam/application/users/UpdateUser';
import { PostgresRefreshTokenRepository } from '@/src/contexts/iam/infrastructure/persistence/PostgresRefreshTokenRepository';
import { PostgresUserRepository } from '@/src/contexts/iam/infrastructure/persistence/PostgresUserRepository';
import { BcryptPasswordHasher } from '@/src/contexts/iam/infrastructure/security/BcryptPasswordHasher';
import { CryptoSecretGenerator } from '@/src/contexts/iam/infrastructure/security/CryptoSecretGenerator';
import { JwtAccessTokenService } from '@/src/contexts/iam/infrastructure/security/JwtAccessTokenService';

import {
  CreateVenue,
  DeleteVenue,
  FindVenue,
  ListVenues,
  UpdateVenue,
} from '@/src/contexts/devices/application/venues/VenueUseCases';
import {
  AuthenticateScreen,
  CreateScreen,
  DeleteScreen,
  FindScreen,
  ListScreens,
  RegisterScreenHeartbeat,
  RotateScreenApiKey,
  UpdateScreen,
} from '@/src/contexts/devices/application/screens/ScreenUseCases';
import { PostgresScreenRepository } from '@/src/contexts/devices/infrastructure/persistence/PostgresScreenRepository';
import { PostgresVenueRepository } from '@/src/contexts/devices/infrastructure/persistence/PostgresVenueRepository';

import { ChangeCampaignStatus } from '@/src/contexts/advertising/application/campaigns/ChangeCampaignStatus';
import { CreateCampaign } from '@/src/contexts/advertising/application/campaigns/CreateCampaign';
import { DeleteCampaign } from '@/src/contexts/advertising/application/campaigns/DeleteCampaign';
import { FindCampaign } from '@/src/contexts/advertising/application/campaigns/FindCampaign';
import { RestoreCampaign } from '@/src/contexts/advertising/application/campaigns/RestoreCampaign';
import { SearchCampaigns } from '@/src/contexts/advertising/application/campaigns/SearchCampaigns';
import { UpdateCampaign } from '@/src/contexts/advertising/application/campaigns/UpdateCampaign';
import { DeleteMedia } from '@/src/contexts/advertising/application/media/DeleteMedia';
import { StreamMedia } from '@/src/contexts/advertising/application/media/StreamMedia';
import { UploadMedia } from '@/src/contexts/advertising/application/media/UploadMedia';
import { GetScreenPlaylist } from '@/src/contexts/advertising/application/playback/GetScreenPlaylist';
import { ListAvailableCampaigns } from '@/src/contexts/advertising/application/playback/ListAvailableCampaigns';
import { PostgresCampaignRepository } from '@/src/contexts/advertising/infrastructure/persistence/PostgresCampaignRepository';
import { PostgresMediaAssetRepository } from '@/src/contexts/advertising/infrastructure/persistence/PostgresMediaAssetRepository';
import { FilesystemMediaStorage } from '@/src/contexts/advertising/infrastructure/storage/FilesystemMediaStorage';

/**
 * Composition root.
 *
 * Es el unico lugar donde la aplicacion conoce implementaciones concretas:
 * aqui se enchufan los adaptadores (Postgres, bcrypt, JWT, disco) a los
 * puertos que declaran el dominio y los casos de uso.
 */
function build(config: AppConfig) {
  const clock = new SystemClock();
  const ids = new UuidGenerator();
  const logger = new ConsoleLogger();

  // --- IAM ---------------------------------------------------------------
  const userRepository = new PostgresUserRepository();
  const refreshTokenRepository = new PostgresRefreshTokenRepository();
  const passwordHasher = new BcryptPasswordHasher();
  const secrets = new CryptoSecretGenerator();
  const accessTokens = new JwtAccessTokenService(config);

  const sessionIssuer = new SessionIssuer(
    refreshTokenRepository,
    accessTokens,
    secrets,
    ids,
    clock,
    config.REFRESH_TOKEN_TTL_DAYS,
  );

  const iam = {
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    accessTokens,
    secrets,
    login: new LoginUser(userRepository, passwordHasher, sessionIssuer),
    refreshSession: new RefreshSession(refreshTokenRepository, userRepository, secrets, sessionIssuer, clock),
    logout: new LogoutSession(refreshTokenRepository, secrets, clock),
    authenticate: new AuthenticateAccessToken(accessTokens, userRepository),
    registerFirstAdmin: new RegisterFirstAdmin(userRepository, passwordHasher, sessionIssuer, ids, clock),
    createUser: new CreateUser(userRepository, passwordHasher, ids, clock),
    listUsers: new ListUsers(userRepository),
    findUser: new FindUser(userRepository),
    updateUser: new UpdateUser(userRepository, clock),
    changePassword: new ChangeUserPassword(userRepository, refreshTokenRepository, passwordHasher, clock),
    deleteUser: new DeleteUser(userRepository, refreshTokenRepository, clock),
  };

  // --- Devices -----------------------------------------------------------
  const venueRepository = new PostgresVenueRepository();
  const screenRepository = new PostgresScreenRepository();

  const devices = {
    venueRepository,
    screenRepository,
    createVenue: new CreateVenue(venueRepository, ids, clock),
    listVenues: new ListVenues(venueRepository),
    findVenue: new FindVenue(venueRepository),
    updateVenue: new UpdateVenue(venueRepository, clock),
    deleteVenue: new DeleteVenue(venueRepository, clock),
    createScreen: new CreateScreen(screenRepository, venueRepository, secrets, ids, clock),
    listScreens: new ListScreens(screenRepository),
    findScreen: new FindScreen(screenRepository),
    updateScreen: new UpdateScreen(screenRepository, venueRepository, clock),
    rotateScreenApiKey: new RotateScreenApiKey(screenRepository, secrets, clock),
    deleteScreen: new DeleteScreen(screenRepository, clock),
    authenticateScreen: new AuthenticateScreen(screenRepository, secrets),
    registerHeartbeat: new RegisterScreenHeartbeat(screenRepository, clock),
  };

  // --- Advertising -------------------------------------------------------
  const mediaStorage = new FilesystemMediaStorage(config.STORAGE_DIR);
  const mediaRepository = new PostgresMediaAssetRepository();
  const campaignRepository = new PostgresCampaignRepository();
  const baseUrl = config.PUBLIC_BASE_URL;

  const advertising = {
    mediaStorage,
    mediaRepository,
    campaignRepository,
    uploadMedia: new UploadMedia(
      mediaStorage,
      mediaRepository,
      ids,
      clock,
      config.MAX_UPLOAD_BYTES,
      baseUrl,
    ),
    streamMedia: new StreamMedia(mediaRepository, mediaStorage),
    deleteMedia: new DeleteMedia(mediaRepository, campaignRepository, mediaStorage),
    createCampaign: new CreateCampaign(
      campaignRepository,
      mediaRepository,
      screenRepository,
      ids,
      clock,
      baseUrl,
    ),
    updateCampaign: new UpdateCampaign(
      campaignRepository,
      mediaRepository,
      screenRepository,
      clock,
      baseUrl,
    ),
    findCampaign: new FindCampaign(campaignRepository, mediaRepository, clock, baseUrl),
    searchCampaigns: new SearchCampaigns(campaignRepository, mediaRepository, clock, baseUrl),
    changeCampaignStatus: new ChangeCampaignStatus(campaignRepository, mediaRepository, clock, baseUrl),
    deleteCampaign: new DeleteCampaign(campaignRepository, clock),
    restoreCampaign: new RestoreCampaign(campaignRepository, mediaRepository, clock, baseUrl),
    getScreenPlaylist: new GetScreenPlaylist(campaignRepository, mediaRepository, clock, baseUrl),
    listAvailableCampaigns: new ListAvailableCampaigns(campaignRepository, mediaRepository, clock, baseUrl),
  };

  return { config, clock, ids, logger, iam, devices, advertising };
}

export type Container = ReturnType<typeof build>;

/** El hot-reload de `next dev` reevalua modulos: el contenedor se memoriza. */
const CONTAINER_KEY = Symbol.for('advertising.container');
type GlobalWithContainer = typeof globalThis & { [CONTAINER_KEY]?: Container };

export function getContainer(): Container {
  const scope = globalThis as GlobalWithContainer;
  if (!scope[CONTAINER_KEY]) {
    scope[CONTAINER_KEY] = build(getConfig());
  }

  return scope[CONTAINER_KEY];
}
