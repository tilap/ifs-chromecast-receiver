const initState = {
    // ID of streaming content
    mediaId: undefined,
    // ID of metadata content
    contentId: undefined,
    sessionId: undefined,
    // stream type
    playbackType: undefined,
    contentType: undefined,
    platformChannelId: undefined,
    proxyChannelId: undefined,

    // in seconds
    currentTime: 0,
    // in seconds
    duration: 0,
    loaded: false,

    // current metadata content
    content: null,
    // next metadata content (only applicable for liveNow streams)
    nextProgram: null,

    pcLock: {
        isLocked: false,
        contentId: null,
        title: null
    },

    // The current receiver context
    context: null,
    // controls chromecast player
    playerManager: null,
}

let store = { ...initState }

const setStore = payload => {
    if (payload.content) {
        payload.contentId = payload.content.id

        const metadata = {
            title: payload.content.title,
            image: {
                src: payload.content.thumbnail,
                format:
                    payload.content.isLive() ||
                    payload.content.isDvr() ||
                    payload.content.isEpisode()
                        ? 'landscape'
                        : 'portrait',
            },
        }

        if(store.isDynamicStream) {
            metadata.sectionStartAbsoluteTime = payload.content.startTime / 1000
            metadata.sectionDuration = payload.content.duration / 1000
        }

        setMetadata(metadata)
    }

    store = {
        ...store,
        ...payload,
    }
}

const setMetadata = ({ title, image = {}, sectionStartAbsoluteTime, sectionDuration }) => {
    if (!store.playerManager) {
        return
    }

    const mediaInfo = store.playerManager.getMediaInformation()

    if (title) {
        mediaInfo.metadata.title = title
    }

    if (image.src) {
        const size =
            image.format === 'landscape' ? { width: 960, height: 540 } : { width: 576, height: 864 }
        mediaInfo.metadata.images = [{ url: image.src, ...size }]
    }

    if(sectionStartAbsoluteTime) {
        mediaInfo.metadata.sectionStartAbsoluteTime = sectionStartAbsoluteTime
    }

    if(sectionDuration) {
        mediaInfo.metadata.sectionDuration = sectionDuration
    }

    store.playerManager.setMediaInformation(mediaInfo)
}

const setPcLock = payload => {
    setStore({
        pcLock: {
            ...store.pcLock,
            ...payload
        }
    })
}

const resetStore = () => {
    store = {
        ...initState,
        pcLock: store.pcLock,
        playerManager: store.playerManager,
        context: store.context,
    }
}

export { store, setStore, setMetadata, setPcLock, resetStore }
