const { CleanWebpackPlugin } = require('clean-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const path = require('path');
const pckg = require('./package.json');
const merge = require('deepmerge');
const fs = require('fs');

// Load client configuration
const client = process.env.CLIENT;
if (!client) {
  throw new Error('Expect CLIENT environement var to be set')
}
const clientConfigurationFile = `./configs/${client}.js`;

if (!fs.existsSync(clientConfigurationFile)) {
  throw new Error('Client configuration file not found');
}

const config = merge(require('./configs/base.js'), require(clientConfigurationFile));

const isDev = process.env.NODE_ENV === 'development';
const mode = isDev ? 'development' : 'production';

module.exports = {
  context: __dirname,
  entry: './src/js/index.js',
  mode,
  output: {
    path: path.resolve(__dirname, './dist'),
    filename: isDev ? '[name]-[hash].js' : `[name]-${config.version}.js`
  },
  devtool: isDev ? 'inline-source-map' : false,
  devServer: isDev ? {
    contentBase: './dist',
    hot: true,
  }: {},
  module: {
    rules: [
      {
        test: /\.js$/,
        exclude: /node_modules/,
        use: ["babel-loader"]
      }
    ]
  },
  plugins: [
    new CleanWebpackPlugin({
      cleanStaleWebpackAssets: !isDev,
    }),
    new HtmlWebpackPlugin({
      template: './src/html/index.ejs',
      templateParameters: {
        mode,
        ...config.html,
      },
      scriptLoading: 'defer',
      hash: true,
    }),
  ].filter(Boolean)
};
