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
const clientConfigurationFile = `./clients/${client}/config.js`;
if (!fs.existsSync(clientConfigurationFile)) {
  throw new Error('Client configuration file not found');
}

const config = merge(require('./configs/base.js'), require(clientConfigurationFile));

// Build version. Use default package.json version or the custom one provided in ENV var
const version = process.env.BUILD_VERSION || pckg.version || 'n/a';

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

  resolve: {
    alias: {
      'client-api': path.resolve(__dirname, `node_modules/volt-api/build/${client}.bundle.js`),
      'client-helpers': path.resolve(__dirname, `clients/${client}/helpers.js`)
    },
  },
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
        version,
        ...config.html,
      },
      scriptLoading: 'defer',
      hash: true,
    }),
  ].filter(Boolean)
};
