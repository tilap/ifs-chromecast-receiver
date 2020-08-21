import logger, { initLogger } from './logger'
import initReceiver from './receiver';
import enableCastDebugLogger from './enableCastDebugLogger'

initLogger();
enableCastDebugLogger({ logger });
initReceiver({ logger });
