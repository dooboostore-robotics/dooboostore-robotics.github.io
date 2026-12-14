const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = {
  mode: 'production',
  entry: './src/index.ts',
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true,
    publicPath: '/'
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: { loader: 'ts-loader', options: { transpileOnly: true } },
        exclude: /node_modules/
      }
    ]
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js'],
    alias: { '@': path.resolve(__dirname, 'src') }
  },
  plugins: [
    // head 주입: script 가 body 라우터 바깥에 있어서 SSG 때 innerHtml 교체에 안 쓸린다.
    new HtmlWebpackPlugin({ template: './src/index.html', filename: 'index.html', inject: 'head' }),
    new HtmlWebpackPlugin({ template: './src/index.html', filename: '404.html', inject: 'head' }),
    new CopyPlugin({ patterns: [{ from: 'assets', to: 'assets' }] }),
  ],
  devServer: {
    port: 3002,
    hot: true,
    historyApiFallback: true,
    static: { directory: path.join(__dirname, 'dist') },
    devMiddleware: { publicPath: '/' }
  },
  devtool: 'source-map'
};
