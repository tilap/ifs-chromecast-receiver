import logger, { initLogger } from './logger'
import initReceiver from './receiver';

initLogger();
initReceiver({ logger });
