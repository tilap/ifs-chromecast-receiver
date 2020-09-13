import { Constants } from 'client-api'
import { initApi, getPlaybackUrl, getCurrentContent } from './api'
import { attachMessageListeners, sendMediaInfoToSubscriber, initPeriodicMediaInfoBroadcast } from './messaging'
import { store, setStore, resetStore } from './store'

import * as tracking from './tracking'

const initReceiver = ({ logger }) => {
    /* <><><><><><><><><><><><><><><><><><><><><>
     * INITIALISATION
     <><><><><><><><><><><><><><><><><><><><><> */
    const context = cast.framework.CastReceiverContext.getInstance()
    const playerManager = context.getPlayerManager()

    setStore({
        context,
        playerManager,
    })

    playerManager.addEventListener(cast.framework.events.EventType.ERROR, data => {
        logger.info('Error', data)
    })

    const playbackConfig = new cast.framework.PlaybackConfig()
    playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE

    playbackConfig.licenseRequestHandler = requestInfo => {
        requestInfo.withCredentials = false
    }

    /* <><><><><><><><><><><><><><><><><><><><><>
     * LOAD NEW STREAM
     <><><><><><><><><><><><><><><><><><><><><> */
    playerManager.setMessageInterceptor(cast.framework.messages.MessageType.LOAD, request => {
        // castDebugLogger.info(LOG_TAG, 'Intercepting load request');
        // logger.info('Intercepting load request')

        return new Promise((resolve, reject) => {
            const { auth, config, ...customData } = request.media.customData

            setStore({ ...customData, mediaId: request.media.contentId, loaded: false, pcLock: { isLocked: false, contentId: null, title: '' } })

            initApi({
                config,
                auth,
            })
                .then(() => getCurrentContent())
                .then(({ content, nextProgram }) => {
                    if (!content) {
                        throw new Error('unknow content')
                    }

                    setStore({
                        content,
                        nextProgram,
                    })

                    getPlaybackUrl().then(
                        result => {
                            // DRM
                            playerManager.getPlaybackConfig().licenseUrl = result.licenseUrl

                            setStore({
                                sessionId: result.sessionId,
                            })

                            logger.info('<<< DYNAMIC ??? >>>', store.isDynamicStream)
                            logger.info('< playback type >', store.playbackType)

                            if (store.isDynamicStream) {
                                request.media.streamType = cast.framework.messages.StreamType.LIVE
                            }

                            request.media.contentUrl = result.url

                            // let metadata = new cast.framework.messages.GenericMediaMetadata();

                            // if(store.isDynamicStream) {

                            //     logger.info('<< duration >>', content.duration)

                            //     metadata.sectionStartAbsoluteTime = content.startTime / 1000
                            //     metadata.sectionDuration = content.duration / 1000
                            // }

                            // request.media.metadata = metadata;


                            logger.info('Intercepting LOAD request done')
                            resolve(request)
                        },
                        err => {
                            logger.info('ERROR', err)
                            playerManager.stop()
                            logger.info('STOPSTOPSTOPSTOPSTOPSTOPSTOPSTOPSTOP')
                            // resetStore()
                            reject(err)
                        },
                    )
                })
        })
    })

    /* <><><><><><><><><><><><><><><><><><><><><>
     * PLAYER EVENTS
     <><><><><><><><><><><><><><><><><><><><><> */
    playerManager.addEventListener(cast.framework.events.EventType.PAUSE, () => {
        tracking.pause()
        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.PLAY, () =>
        sendMediaInfoToSubscriber(),
    )

    playerManager.addEventListener(cast.framework.events.EventType.PLAYING, () => {
        logger.info(' <<< PLAY >>>')
        if (store.loaded) {
            return
        }
        
        logger.info('<><><><><><><><><><><><><><><><><><>')

        setStore({
            loaded: true,
        })

        let seekTime = 0

        if (store.startPosition) {
            seekTime = store.startPosition
        } else {
            if (
                store.playbackType === Constants.playbackType.liveNow &&
                Number.isFinite(store.duration)
            ) {
                seekTime = store.duration
            }
        }

        logger.info('SEEK : ', seekTime)

        playerManager.seek(seekTime)

        tracking.start()

        logger.info('<><><><><><><><><><><><><><><><><><>')
    })

    playerManager.addEventListener(cast.framework.events.EventType.MEDIA_FINISHED, () => {
        logger.info('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!')
        logger.info(' <><><> STOP <><><> ')
        logger.info('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!')
        
        tracking.endSession({ reason: Constants.session.endReasons.unknown  })
        
        sendMediaInfoToSubscriber()
        resetStore()
    })

    playerManager.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, () => {
        const mediaInfo = playerManager.getMediaInformation()

        if (store.isDynamicStream) {
            const liveSeekableRange = playerManager.getLiveSeekableRange()
            mediaInfo.duration = liveSeekableRange.end - liveSeekableRange.start
        }

        setStore({
            duration: mediaInfo.duration,
        })

        sendMediaInfoToSubscriber()

        logger.info('< LOADED >')

        playerManager.seek(1)
    })

    playerManager.addEventListener(cast.framework.events.EventType.TIME_UPDATE, data => {
        tracking.progress({ position: data.currentMediaTime })
    })

    playerManager.addEventListener(cast.framework.events.EventType.REQUEST_SEEK, data => {
        tracking.seek({ position: data.requestData.currentTime })
    })

    /* <><><><><><><><><><><><><><><><><><><><><>
     * INITIALISE MESSAGE LISTENERS/EMITTERS
     <><><><><><><><><><><><><><><><><><><><><> */
    attachMessageListeners()
    initPeriodicMediaInfoBroadcast()

    /* <><><><><><><><><><><><><><><><><><><><><>
     * START CONTEXT
     <><><><><><><><><><><><><><><><><><><><><> */
    context.start({ playbackConfig })
}

export default initReceiver
