const LOG_BOX_ID = 'logs';

let loggerMessages = [];
const logger = {
  info: (message, extra = null) => {
    loggerMessages.push({ message, extra });
    loggerMessages = loggerMessages.slice(Math.max(loggerMessages.length - 8, 0))

    const dom = document.getElementById(LOG_BOX_ID)
    if (dom) {
      dom.innerHTML =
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
}

export default logger;
