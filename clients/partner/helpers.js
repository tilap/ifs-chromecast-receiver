import {
    SmartLib,
    LoggerManager,
    PlayerEventListener,
} from './broadpeak/GenericMetricLib-min'

let isSmartLibInit = false
let playbackData = {}

const _getGenericPlayerApi = () => {
    return {
        getPlayerName: () => 'Chromecast', // TBX
        getVersion: () => null, // TBC
        getOSName: () => 'Chromecast', //TBC
        getDeviceVersion: null, //TBC
        getDeviceType: () => 'mobile',
        getTotalDuration: () => (playbackData.duration ? playbackData.duration * 1000 : 0),
        getCurrentPosition: () => (playbackData.position ? playbackData.position * 1000 : 0),
        getCurrentBitrate: () => 0,
    }
}

export const getTrackingApi = () => {
    if (!isSmartLibInit) {
        // SHUT THE FUCK UPPPPPPP (comment this line to display logs)
        LoggerManager.getInstance().setLogLevel(-1)

        SmartLib.init(
            _getGenericPlayerApi(), // genericPlayerApi
            null, // playerListener
            '', // analyticsAddress SmartLib correctly consider that empty string disable analytics
            false, // allowMultipath
            true, // forceTeardown
            null, // nanoCDNHost, SmartLib only recognized a string or null....
            '*', // broadpeakDomainNames
        )

        isSmartLibInit = true
    }

    return SmartLib
}

export const getPlayerEventListener = () => {
    return PlayerEventListener
}

/**
 * @param {String} licenseUrl
 * @param {Object} data
 * @param {String} data.assetId
 * @param {String} data.channelPlatformId
 * @param {Boolean} data.isLive
 * @param {Boolean} data.isDvr
 * @param {Boolean} data.isDvrOngoing
 */
export const getLicenseServerUrl = (
    licenseUrl,
    { assetId, channelPlatformId, isLive, isDvr, isDvrOngoing },
) => {
    const params = new URLSearchParams()
    params.append('DeviceUID', '')
    params.append('RootStatus', 'false')
    params.append('DRMLevel', '3')
    params.append('Roaming', 'false')
    params.append('AssetId', isLive || isDvr ? channelPlatformId : assetId)
    params.append('RequestType', isLive || isDvrOngoing ? 1 : 0)

    return `${licenseUrl}?${params.toString()}`
}

/**
 * For Partner the streamUrl retrieved from SeaChange should be converted through the SmartLib
 * (Broadpick lib) to get the right stream url to use (load balancing, tracking ? don't know why)
 *
 * Note: This helper is called only if defined, to avoid other client to define an useless helper.
 *
 * @param {String} streamUrl
 * @returns {Promise<String>} A promise resolved with the right stream url to use
 */
export const convertStreamUrl = streamUrl => {
    return new Promise((resolve, reject) => {
        return getTrackingApi().getURL(streamUrl, resolve, reject)
    })
}

/**
 * @param {Object|Boolean} data Playback data to update. `false` === data are reset
 * @param {Number} [data.duration] stream duration in milliseconds
 * @param {Number} [data.position] stream current position in milliseconds
 */
export const updatePlaybackData = data => {
    if (data) {
        playbackData = {
            ...playbackData,
            ...data,
        }
    } else {
        playbackData = {}
    }
}