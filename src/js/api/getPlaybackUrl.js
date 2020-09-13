import { Constants } from 'client-api'
import { getLicenseServerUrl, convertStreamUrl } from 'client-helpers'
import { from } from 'rxjs'
import { map, mergeMap } from 'rxjs/operators'
import { store } from '../store'

import { promisifyObservable } from './helpers'
import { getChannelRollingBuffer } from './metaData'
import { voltApi } from './voltApi'

const { platform, playbackType } = Constants

const parseResult$ = result => {
    const licenseUrl = getLicenseServerUrl(result.drm.licenseUrl, {
        assetId: result.assetId,
        channelPlatformId: store.platformChannelId,
        isLive: store.content.isLive(),
        isDvr: store.content.isDvr(),
        isDvrOngoing:
            store.content.isDvr() && store.playbackType === Constants.playbackType.dvrOngoing,
    })

    return from(
        convertStreamUrl(result.url).then(convertedUrl => ({
            url: convertedUrl,
            sessionId: result.sessionId,
            keepAlive: result.keepAlive,
            licenseUrl,
        })),
    )
}

const getVodUrl = () => {
    return promisifyObservable(
        voltApi.platformApi.programApi.getProgramPlatformId(store.mediaId, false).pipe(
            map(data => {
                return data && data.playBackPlatformId
            }),
            mergeMap(playbackContentId => {
                return voltApi.platformApi.playerApi.getVodStreamUrl(
                    playbackContentId,
                    platform.chrome,
                )
            }),
            mergeMap(parseResult$),
        ),
    )
}

const getLiveUrl = () => {
    return promisifyObservable(
        voltApi.platformApi.playerApi
            .getLiveStreamUrl(store.platformChannelId, platform.chrome)
            .pipe(mergeMap(parseResult$)),
    )
}

const getReplayUrl = () => {
    return getChannelRollingBuffer().then(({ rollingBufferId }) => {
        return rollingBufferId
            ? promisifyObservable(
                  voltApi.platformApi.playerApi
                      .getRollingBufferStreamUrl(
                          {
                              programId: store.mediaId,
                              channelId: store.platformChannelId,
                              rollingBufferId,
                              rollingBufferTime: store.content.startTime,
                          },
                          platform.chrome,
                      )
                      .pipe(mergeMap(parseResult$)),
              )
            : Promise.reject()
    })
}

const getStartOverUrl = () => {
    return getChannelRollingBuffer().then(({ rollingBufferId }) => {
        return rollingBufferId
            ? promisifyObservable(
                  voltApi.platformApi.playerApi
                      .getStartOverStreamUrl(
                          {
                              programId: store.mediaId,
                              channelId: store.platformChannelId,
                              rollingBufferId,
                              rollingBufferTime: store.content.startTime,
                          },
                          platform.chrome,
                      )
                      .pipe(mergeMap(parseResult$)),
              )
            : Promise.reject()
    })
}

const getDvrUrl = () => {
    return getChannelRollingBuffer().then(({ rollingBufferId }) => {
        return rollingBufferId
            ? promisifyObservable(
                  voltApi.platformApi.playerApi
                      .getDvrStreamUrl({
                          id: store.mediaId,
                          isOngoing:
                              store.content.isDvr() &&
                              store.playbackType === Constants.playbackType.dvrOngoing,
                          startTime: store.content.startTime,
                          rollingBufferId: store.rollingBufferId,
                          platform: platform.chrome,
                      })
                      .pipe(mergeMap(parseResult$)),
              )
            : Promise.reject()
    })
}

export const getPlaybackUrl = () => {
    switch (store.playbackType) {
        case playbackType.vod:
        case playbackType.trailer:
            return getVodUrl()
        case playbackType.liveNow:
            return getLiveUrl()
        case playbackType.liveStartOver:
            return getStartOverUrl()
        case playbackType.replay:
            return getReplayUrl()
        case playbackType.dvrPast:
        case playbackType.dvrOngoing:
            return getDvrUrl()
        default:
            return Promise.reject()
    }
}
