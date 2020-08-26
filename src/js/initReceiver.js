/* global cast */

const MESSAGE_CHANNEL = 'urn:x-cast:com.reactnative.googlecast.voltmobile'

const initReceiver = ({ logger }) => {
  // ---------------------------------------------------------------
  // Local store
  // ---------------------------------------------------------------
  const store = {
    isLiveNow: false,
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

        store.isLiveNow = request.media.customData.isLiveNow
        if(store.isLiveNow) {
          request.media.streamType = cast.framework.messages.StreamType.LIVE;
        }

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

  const subscribers = new Map();

  const sendMediaInfoToSubscriber = () => {
    if (subscribers.size === 0) {
      logger.info('sendMediaInfoToSubscriber cancelled (no user connected)')
      return false;
    }

    const payload = {
      type: 'CURRENT_MEDIA',
      data: playerManager.getMediaInformation()
    }

    if(store.isLiveNow) {
      const liveSeekableRange = playerManager.getLiveSeekableRange()
      payload.data.duration = liveSeekableRange.end - liveSeekableRange.start
    }

    Array.from(subscribers.keys()).forEach((subscribers) => {
      context.sendCustomMessage(MESSAGE_CHANNEL, subscriber, payload);
      logger.info('sendMediaInfoToSubscriber with data', { subscriber })
    })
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

  playerManager.addEventListener(
    cast.framework.events.EventType.PLAYER_LOAD_COMPLETE,
    () => sendMediaInfoToSubscriber()
  );

  context.addEventListener(
    cast.framework.system.EventType.SENDER_CONNECTED,
    // type, target, g, defaultPrevented, data, senderId, userAgent
    ({ senderId }) => {
      logger.info('[chromecast] Sender connected', senderId);
      subscribers.set(senderId, Date.now());
      sendMediaInfoToSubscriber();
    }
  )

  context.addEventListener(
    cast.framework.system.EventType.SENDER_DISCONNECTED,
    ({ senderId }) => {
      logger.info('remove senderId', senderId)
      subscribers.delete(senderId);
    }
  )

  context.addCustomMessageListener(MESSAGE_CHANNEL, ({ data, senderId }) => {
    logger.info('received message', data)

    const { type = '' } = data;

    switch (type) {
      case 'GET_CURRENT_MEDIA': {
        logger.info('Handle GET_CURRENT_MEDIA')
        sendMediaInfoToSubscriber(senderId);
        break;
      }
      default:
        logger.info('Message not handled', { data, senderId, type })
    }
  })

  context.start({ playbackConfig });
}

export default initReceiver;
