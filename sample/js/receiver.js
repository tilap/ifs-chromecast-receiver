const logger = {
  info: (message, extra = {}) => {
    document.getElementById('logs').innerHTML = 
      document.getElementById('logs').innerHTML + 
      '<div>' +
        '<div>' + message + '</div>' + 
        '<div>' + JSON.stringify(extra) + '</div>' +
      '</div>';
  }
}
logger.info('INIT')

const context = cast.framework.CastReceiverContext.getInstance();
const playerManager = context.getPlayerManager();

const StreamType = {
  DASH: 'application/dash+xml',
  HLS: 'application/x-mpegurl'
}
const TEST_STREAM_TYPE = StreamType.DASH

// Debug Logger
const castDebugLogger = cast.debug.CastDebugLogger.getInstance();
const LOG_TAG = 'MyAPP.LOG';

// Enable debug logger and show a 'DEBUG MODE' overlay at top left corner.
castDebugLogger.setEnabled(true);

// Show debug overlay
// castDebugLogger.showDebugLogs(true);

// Set verbosity level for Core events.
castDebugLogger.loggerLevelByEvents = {
  'cast.framework.events.category.CORE': cast.framework.LoggerLevel.INFO,
  'cast.framework.events.EventType.MEDIA_STATUS': cast.framework.LoggerLevel.DEBUG
}

// Set verbosity level for custom tags.
castDebugLogger.loggerLevelByTags = {
    LOG_TAG: cast.framework.LoggerLevel.DEBUG,
};

const playbackConfig = new cast.framework.PlaybackConfig();
playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE;
// playbackConfig.licenseUrl = 'https://drm-widevine-licensing.axtest.net/AcquireLicense'
// playbackConfig.licenseUrl = 'http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=71b3aeb4-c7a0-4596-9a34-2b43d6aa1faf&RequestType=0'

// VOD : The Expandables
// playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=52b79bcc-40ba-45e2-ad1b-23793cd4653d&RequestType=0'

// LIVE : Vice
// playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=1167&RequestType=1'


// VOD : Frozen
playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=3b9358d9-a329-4cd8-ba0e-e7b89582110d&RequestType=0'


playbackConfig.licenseRequestHandler = requestInfo => {
  logger.info('requestInfo')
  requestInfo.withCredentials = false
  // requestInfo.headers = {
  //   "X-AxDRM-Message": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJjb21fa2V5X2lkIjoiYjMzNjRlYjUtNTFmNi00YWUzLThjOTgtMzNjZWQ1ZTMxYzc4IiwibWVzc2FnZSI6eyJ0eXBlIjoiZW50aXRsZW1lbnRfbWVzc2FnZSIsImZpcnN0X3BsYXlfZXhwaXJhdGlvbiI6NjAsInBsYXlyZWFkeSI6eyJyZWFsX3RpbWVfZXhwaXJhdGlvbiI6dHJ1ZX0sImtleXMiOlt7ImlkIjoiOWViNDA1MGQtZTQ0Yi00ODAyLTkzMmUtMjdkNzUwODNlMjY2IiwiZW5jcnlwdGVkX2tleSI6ImxLM09qSExZVzI0Y3Iya3RSNzRmbnc9PSJ9XX19.FAbIiPxX8BHi9RwfzD7Yn-wugU19ghrkBFKsaCPrZmU"
  // }
};

playerManager.setMessageInterceptor(
  cast.framework.messages.MessageType.LOAD,
  request => {
    castDebugLogger.info(LOG_TAG, 'Intercepting LOAD request');
    logger.info('Intercepting LOAD request')

    return new Promise((resolve, reject) => {      
      logger.info('licenseUrl', request.media.customData.licenseUrl)
      logger.info('src', request.media.contentId)

      
      request.media.contentUrl = request.media.contentId
      // request.media.contentUrl = 'https://media.axprod.net/TestVectors/v7-MultiDRM-SingleKey/Manifest_1080p.mpd'
      // request.media.contentUrl = 'https://edge1mba2rh.partner.co.il:443/bpk-token/mfg4d4ei5aaaaaaaagvoxfaaaaaaaaaaaaakd0ugqboct1mi/0005819/vod/71b3aeb4-c7a0-4596-9a34-2b43d6aa1faf/71b3aeb4-c7a0-4596-9a34-2b43d6aa1faf.ism/manifest.mpd'

      // logger.info('request.media.metadata', request.media.metadata);

      let metadata = new cast.framework.messages.GenericMediaMetadata();
      metadata.title = request.media && request.media.metadata && request.media.metadatatitle || 'no title'
      metadata.subtitle = request.media && request.media.metadata && request.media.metadata.subtitle || 'no subtitle'
      request.media.metadata = metadata;

      logger.info('Intercepting LOAD request RESOLVE')
      resolve(request);
    })
  });

  context.start({ playbackConfig });

//   playerManager.setMediaPlaybackInfoHandler((loadRequest, playbackConfig) => {
//       logger.info('playbackConfig')
//       logger.info('loadRequest')
    
//       playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE;
//       // playbackConfig.licenseUrl = loadRequest.media.customData.licenseUrl;
//       // playbackConfig.licenseUrl = 'https://drm-widevine-licensing.axtest.net/AcquireLicense'

//       // playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE;
//       // playbackConfig.licenseUrl = 'https://drm-widevine-licensing.axtest.net/AcquireLicense'

//       playbackConfig.licenseRequestHandler = requestInfo => {
//       logger.info('requestInfo')
//       requestInfo.withCredentials = true
//       // requestInfo.headers = {
//       //   "X-AxDRM-Message": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJjb21fa2V5X2lkIjoiYjMzNjRlYjUtNTFmNi00YWUzLThjOTgtMzNjZWQ1ZTMxYzc4IiwibWVzc2FnZSI6eyJ0eXBlIjoiZW50aXRsZW1lbnRfbWVzc2FnZSIsImZpcnN0X3BsYXlfZXhwaXJhdGlvbiI6NjAsInBsYXlyZWFkeSI6eyJyZWFsX3RpbWVfZXhwaXJhdGlvbiI6dHJ1ZX0sImtleXMiOlt7ImlkIjoiOWViNDA1MGQtZTQ0Yi00ODAyLTkzMmUtMjdkNzUwODNlMjY2IiwiZW5jcnlwdGVkX2tleSI6ImxLM09qSExZVzI0Y3Iya3RSNzRmbnc9PSJ9XX19.FAbIiPxX8BHi9RwfzD7Yn-wugU19ghrkBFKsaCPrZmU"
//       // }
// };

//       return playbackConfig
//   });
  
  

  playerManager.addEventListener(
    cast.framework.events.EventType.ERROR,
    data => {
      logger.info('Error', data)
    }
  );

