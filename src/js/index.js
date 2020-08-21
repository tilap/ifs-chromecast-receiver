import logger, { initLogger } from './logger'
import initReceiver from './initReceiver';
import enableCastDebugLogger from './enableCastDebugLogger'

initLogger();
enableCastDebugLogger({ logger });
initReceiver({ logger });
