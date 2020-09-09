import logger, { initLogger } from './logger'
import initReceiver from './initReceiver';
import enableCastDebugLogger from './enableCastDebugLogger' 

try {
  initLogger();
} catch(error) {
  logger.info('initLogger failed', { error })
}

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


