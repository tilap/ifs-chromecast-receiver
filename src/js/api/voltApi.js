import { VoltApi } from 'client-api'

let voltApi

const initApi = ({config, auth}) => {
    voltApi = new VoltApi(config)
    return voltApi.platformApi.authApi.injectAuthKeys(auth)
}

export { voltApi, initApi }