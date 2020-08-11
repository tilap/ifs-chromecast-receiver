// ---------------------------------------------------------------
// For debugging purpose if you need :)
// ---------------------------------------------------------------

// playbackConfig.licenseUrl = 'https://drm-widevine-licensing.axtest.net/AcquireLicense'
// playbackConfig.licenseUrl = 'http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=71b3aeb4-c7a0-4596-9a34-2b43d6aa1faf&RequestType=0'

// VOD : The Expandables
// playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=52b79bcc-40ba-45e2-ad1b-23793cd4653d&RequestType=0'

// LIVE : Vice
// playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=1167&RequestType=1'

// VOD : Frozen
// playbackConfig.licenseUrl = 'http://10.0.2.158:3030/http://sno.partner.co.il/WV/Proxy/DRM?DeviceUID=&RootStatus=false&DRMLevel=3&Roaming=false&AssetId=3b9358d9-a329-4cd8-ba0e-e7b89582110d&RequestType=0'


// ---------------------------------------------------------------
// Utils
// ---------------------------------------------------------------

let loggerMessages = [];
const logger = {
  info: (message, extra = null) => {
    loggerMessages.push({ message, extra });
    loggerMessages = loggerMessages.slice(Math.max(loggerMessages.length - 8, 0))

    document.getElementById('logs').innerHTML = 
    loggerMessages.map(({ message, extra }) => {
      const infos = extra ? '<div>' + JSON.stringify(extra) + '</div>' : '';
      const now = new Date();
      return (
        '<div>' +
          '<div> /::\ [' + now.getHours() + ':' + now.getMinutes() + ':' + now.getSeconds() + '] 👉 ' + message + '</div>' + infos +
        '</div>'
      );
    }).join('');
  }
}

// ---------------------------------------------------------------
// Constants
// ---------------------------------------------------------------
const MESSAGE_CHANNEL = 'urn:x-cast:com.reactnative.googlecast.voltmobile'
const StreamType = {
  DASH: 'application/dash+xml',
  HLS: 'application/x-mpegurl'
}
const TEST_STREAM_TYPE = StreamType.DASH

// ---------------------------------------------------------------
// Local store
// ---------------------------------------------------------------
let store = {};

// ---------------------------------------------------------------
// Init
// ---------------------------------------------------------------

logger.info('Chromecast receiver init')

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

// ---------------------------------------------------------------
// Player
// ---------------------------------------------------------------
const context = cast.framework.CastReceiverContext.getInstance();

const playerManager = context.getPlayerManager();
playerManager.addEventListener(
  cast.framework.events.EventType.ERROR,
  data => {
    logger.info('Error', data)
  }
);

const playbackConfig = new cast.framework.PlaybackConfig();
playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE;

playbackConfig.licenseRequestHandler = requestInfo => {
  requestInfo.withCredentials = false
};

playerManager.setMessageInterceptor(
  cast.framework.messages.MessageType.LOAD,
  request => {
    castDebugLogger.info(LOG_TAG, 'Intercepting load request');
    logger.info('Intercepting load request')

    return new Promise((resolve) => {      
      logger.info('licenseUrl', request.media.customData.licenseUrl)
      logger.info('src', request.media.contentId)

      playerManager.getPlaybackConfig().licenseUrl = request.media.customData.licenseUrl
      
      request.media.contentUrl = request.media.contentId
     
      let metadata = new cast.framework.messages.GenericMediaMetadata();
      metadata.title = request.media && request.media.metadata && request.media.metadata.title || 'no title'
      metadata.images = request.media && request.media.metadata && request.media.metadata.images || []
      request.media.metadata = metadata;

      logger.info('Intercepting LOAD request done')
      resolve(request);
    })
  }
);



let subscriber = null; // We cannot have many subscriber at once

const sendMediaInfoToSubscriber = () => {
  if (!subscriber) {
    logger.info('sendMediaInfoToSubscriber cancelled (disabled)')
    return false;
  }

  const payload = { 
    type: 'CURRENT_MEDIA',
    data: playerManager.getMediaInformation()
  }
  context.sendCustomMessage(MESSAGE_CHANNEL, subscriber, payload);
  logger.info('sendMediaInfoToSubscriber', payload)
  return true;
}

playerManager.addEventListener(
  cast.framework.events.EventType.PAUSE,
  () => sendMediaInfoToSubscriber()
);

playerManager.addEventListener(
  cast.framework.events.EventType.PLAY,
  () => sendMediaInfoToSubscriber()
);

playerManager.addEventListener(
  cast.framework.events.EventType.MEDIA_FINISHED,
  () => sendMediaInfoToSubscriber()
);

context.addEventListener(
  cast.framework.system.EventType.SENDER_CONNECTED,
  // type, target, g, defaultPrevented, data, senderId, userAgent
  ({ senderId }) => {
    logger.info('[chromecast] Sender connected', senderId);
    subscriber = senderId;
    sendMediaInfoToSubscriber();
  }
)

context.addEventListener(
  cast.framework.system.EventType.SENDER_DISCONNECTED,
  () => {
    subscriber = null;
  }
)

// To handle custom messages
// Was used to sync media status but found better way based on events.
// I let it there for future use
context.addCustomMessageListener(MESSAGE_CHANNEL, ({ data, senderId }) => {
  logger.info('received message', data)

  const { type = '' } = data;

  switch (type) {
    // case 'SUBSCRIBE': {
    //   subscriber = senderId;
    //   logger.info('Subscription registered', { senderId })
    //   sendMediaInfoToSubscriber();
    //   break;
    // }
    default:
      logger.info('Message not handled', { data, senderId, type })
  }
})

context.start({ playbackConfig });
