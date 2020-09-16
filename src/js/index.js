import logger from './logger'
import initReceiver from './initReceiver';
import enableCastDebugLogger from './enableCastDebugLogger'

try {
  enableCastDebugLogger({ logger });
} catch(error) {
  logger.info('enableCastDebugLogger failed', { error })
}

try {
  initReceiver({ logger });
} catch(error) {
  logger.info('initReceiver failed', { error })
}


