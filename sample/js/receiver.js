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
playbackConfig.licenseUrl = 'https://drm-widevine-licensing.axtest.net/AcquireLicense'

logger.info('widevine', cast.framework.ContentProtection.WIDEVINE)

playbackConfig.licenseRequestHandler = requestInfo => {
  logger.info('requestInfo')
  requestInfo.withCredentials
  requestInfo.headers = {
    "X-AxDRM-Message": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJjb21fa2V5X2lkIjoiYjMzNjRlYjUtNTFmNi00YWUzLThjOTgtMzNjZWQ1ZTMxYzc4IiwibWVzc2FnZSI6eyJ0eXBlIjoiZW50aXRsZW1lbnRfbWVzc2FnZSIsImZpcnN0X3BsYXlfZXhwaXJhdGlvbiI6NjAsInBsYXlyZWFkeSI6eyJyZWFsX3RpbWVfZXhwaXJhdGlvbiI6dHJ1ZX0sImtleXMiOlt7ImlkIjoiOWViNDA1MGQtZTQ0Yi00ODAyLTkzMmUtMjdkNzUwODNlMjY2IiwiZW5jcnlwdGVkX2tleSI6ImxLM09qSExZVzI0Y3Iya3RSNzRmbnc9PSJ9XX19.FAbIiPxX8BHi9RwfzD7Yn-wugU19ghrkBFKsaCPrZmU"
  }
};

playerManager.setMessageInterceptor(
  cast.framework.messages.MessageType.LOAD,
  request => {
    castDebugLogger.info(LOG_TAG, 'Intercepting LOAD request');
    logger.info('Intercepting LOAD request')

    return new Promise((resolve, reject) => {      
      logger.info('licenseUrl', request.media.customData.licenseUrl)
      logger.info('src', request.media.contentId)

      
      // request.media.contentUrl = request.media.contentId
      request.media.contentUrl = 'https://media.axprod.net/TestVectors/v7-MultiDRM-SingleKey/Manifest_1080p.mpd'

      // logger.info('request.media.metadata', request.media.metadata);

      let metadata = new cast.framework.messages.GenericMediaMetadata();
      metadata.title = request.media && request.media.metadata && request.media.metadatatitle || 'no title'
      metadata.subtitle = request.media && request.media.metadata && request.media.metadata.subtitle || 'no subtitle'
      request.media.metadata = metadata;

      logger.info('Intercepting LOAD request RESOLVE')
      resolve(request);
    })
  });

  context.start({playbackConfig});

  playerManager.setMediaPlaybackInfoHandler((loadRequest, playbackConfig) => {
    return new Promise((resolve) => {
      logger.info('playbackConfig')
      logger.info('loadRequest')
    
      playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE;
      // playbackConfig.licenseUrl = loadRequest.media.customData.licenseUrl;
      resolve(playbackConfig)
    })
  });
  
  

  playerManager.addEventListener(
    cast.framework.events.EventType.ERROR,
    data => {
      logger.info('Error', data)
    }
  );

