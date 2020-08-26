const LOG_BOX_ID = 'logs';

export const initLogger = () => {
  const dom = document.getElementById(LOG_BOX_ID)
  if (!dom) {
    const lobBox = document.createElement('div');
    lobBox.id = LOG_BOX_ID;
    lobBox.style.cssText = 'position: absolute; z-index: 1000; top: 20px; right: 40px; max-width: 800px; background: rgba(0,0,0,.6); color: #fff; border: 1px solid rgba(255,0,0,.5);; padding: 5px; padding: 5px; font-size: 10px';
    document.body.appendChild(lobBox);
  }
}

let loggerMessages = [];
const logger = {
  info: (message, extra = null) => {
    loggerMessages.push({ message, extra });
    loggerMessages = loggerMessages.slice(Math.max(loggerMessages.length - 8, 0))

    document.getElementById(LOG_BOX_ID).innerHTML =
    loggerMessages.map(({ message, extra }) => {
      const infos = extra ? '<div>' + JSON.stringify(extra) + '</div>' : '';
      const now = new Date();
      return (
        '<div>' +
          '<div>[' + now.getHours() + ':' + now.getMinutes() + ':' + now.getSeconds() + '] 👉 ' + message + '</div>' + infos +
        '</div>'
      );
    }).join('');
  }
}

export default logger;
