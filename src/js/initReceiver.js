import { Constants } from 'client-api'
import { initApi, getPlaybackUrl, getCurrentContent } from './api'
import { attachMessageListeners, sendMediaInfoToSubscriber } from './messaging'
import { store, setStore } from './store'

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
        logger.info('Intercepting load request')

        return new Promise(resolve => {
            const { auth, config, ...customData } = request.media.customData

            setStore({ ...customData, mediaId: request.media.contentId })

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

                            if (store.playbackType === Constants.playbackType.liveNow) {
                                request.media.streamType = cast.framework.messages.StreamType.LIVE
                            }

                            request.media.contentUrl = result.url

                            // set to true when playback starts
                            setStore({
                                loaded: false,
                            })

                            logger.info('Intercepting LOAD request done')
                            resolve(request)
                        },
                        err => {
                            logger.info('ERROR', err)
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
        if (store.loaded) {
            return
        }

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

        playerManager.seek(seekTime)
    })

    playerManager.addEventListener(cast.framework.events.EventType.MEDIA_FINISHED, () => {
        setStore({
            loaded: false,
        })

        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, () => {
        const mediaInfo = playerManager.getMediaInformation()

        if (store.playbackType === Constants.playbackType.liveNow) {
            const liveSeekableRange = playerManager.getLiveSeekableRange()
            mediaInfo.duration = liveSeekableRange.end - liveSeekableRange.start
        }

        setStore({
            duration: mediaInfo.duration,
        })

        tracking.start()
        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.TIME_UPDATE, data => {
        tracking.progress({ position: data.currentMediaTime })
    })

    playerManager.addEventListener(cast.framework.events.EventType.REQUEST_SEEK, data => {
        tracking.seek({ position: data.requestData.currentTime })
    })

    /* <><><><><><><><><><><><><><><><><><><><><>
     * INITIALISE MESSAGE LISTENERS
     <><><><><><><><><><><><><><><><><><><><><> */
    attachMessageListeners()

    /* <><><><><><><><><><><><><><><><><><><><><>
     * START CONTEXT
     <><><><><><><><><><><><><><><><><><><><><> */
    context.start({ playbackConfig })
}

export default initReceiver
