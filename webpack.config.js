const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");

const page = (chunk, filename) =>
  new HtmlWebpackPlugin({
    template: `./src/renderer/${filename}`,
    filename,
    chunks: [chunk],
    minify: { collapseWhitespace: true, removeComments: true },
  });

module.exports = {
  mode: "production",
  devtool: false,
  entry: {
    app: "./src/renderer/index.jsx",
    stage: "./src/renderer/stage/index.jsx",
  },
  output: {
    path: path.resolve(__dirname, "dist/renderer"),
    filename: "[name].js",
    assetModuleFilename: "assets/[name][ext]",
    clean: true,
  },
  cache: {
    type: "filesystem",
    cacheDirectory: path.resolve(__dirname, "node_modules/.cache/webpack"),
  },
  resolve: {
    extensions: [".js", ".jsx"],
  },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            cacheDirectory: true,
            presets: [
              [
                "@babel/preset-env",
                { targets: { electron: "40" }, bugfixes: true },
              ],
              ["@babel/preset-react", { runtime: "automatic" }],
            ],
          },
        },
      },
      {
        test: /\.css$/,
        use: [MiniCssExtractPlugin.loader, "css-loader", "postcss-loader"],
      },
      {
        test: /\.(png|jpg|svg|ico|woff2)$/,
        type: "asset/resource",
      },
    ],
  },
  plugins: [
    page("app", "index.html"),
    page("stage", "stage.html"),
    new MiniCssExtractPlugin({
      filename: "[name].css",
    }),
  ],
  performance: {
    hints: false,
  },
  target: "web",
};
