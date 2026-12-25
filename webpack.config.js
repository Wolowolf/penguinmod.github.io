const defaultsDeep = require('lodash.defaultsdeep');
var path = require('path');
var webpack = require('webpack');

// Plugins
var CopyWebpackPlugin = require('copy-webpack-plugin');
var HtmlWebpackPlugin = require('html-webpack-plugin');
var HardSourceWebpackPlugin = require('hard-source-webpack-plugin');

// PostCss
var autoprefixer = require('autoprefixer');
var postcssVars = require('postcss-simple-vars');
var postcssImport = require('postcss-import');

const STATIC_PATH = process.env.STATIC_PATH || '/static';

let root = process.env.ROOT || '';
if (root.length > 0 && !root.endsWith('/')) {
    throw new Error('If ROOT is defined, it must have a trailing slash.');
}

const htmlWebpackPluginCommon = {
    root: root,
    meta: JSON.parse(process.env.EXTRA_META || '{}')
};

const base = {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    devtool: process.env.SOURCEMAP ? process.env.SOURCEMAP : process.env.NODE_ENV === 'production' ? false : 'cheap-module-source-map',
    devServer: {
        contentBase: path.resolve(__dirname, 'build'),
        host: '0.0.0.0',
        compress: true,
        port: process.env.PORT || 8601
    },
    output: {
        library: 'GUI',
        filename: process.env.NODE_ENV === 'production' ? 'js/[name].[contenthash].js' : 'js/[name].js',
        chunkFilename: process.env.NODE_ENV === 'production' ? 'js/[name].[contenthash].js' : 'js/[name].js',
        publicPath: root
    },
    resolve: {
        symlinks: false,
        alias: {
            'text-encoding$': path.resolve(__dirname, 'src/lib/tw-text-encoder'),
            'scratch-render-fonts$': path.resolve(__dirname, 'src/lib/tw-scratch-render-fonts'),
            // tw: use the package's source (not its prebuilt dist) so tw-l10n-trim-loader can leave languages out
            '@turbowarp/scratch-l10n$': path.resolve(__dirname, 'node_modules/@turbowarp/scratch-l10n/src/index.js')
        }
    },
    node: { fs: 'empty' },
    module: {
        rules: [
            {
                // tw: leave some interface languages out of the build
                test: /node_modules[\\/]@turbowarp[\\/]scratch-l10n[\\/](src|locales)[\\/][^\\/]+\.js$/,
                enforce: 'pre',
                loader: path.resolve(__dirname, 'src/lib/tw-l10n-trim-loader.js')
            },
            {
                test: /\.jsx?$/,
                include: [
                    path.resolve(__dirname, 'src'),
                    /node_modules[\\/]scratch-[^\\/]+[\\/]src/,
                    /node_modules[\\/]pify/,
                    /node_modules[\\/]@turbowarp[\\/]scratch-l10n[\\/]src/,
                    /node_modules[\\/]@vernier[\\/]godirect/
                ],
                use: [
                    {
                        loader: 'cache-loader',
                        options: {
                            cacheDirectory: path.resolve(__dirname, '.webpack/cache1-babel')
                        }
                    },
                    {
                        loader: 'babel-loader',
                        options: {
                            babelrc: false,
                            plugins: [
                                ['react-intl', {
                                    messagesDir: './translations/messages/'
                                }]
                            ],
                            presets: ['@babel/preset-env', '@babel/preset-react']
                        }
                    }
                ]
            },
            {
                test: /\.css$/,
                use: [
                    { loader: 'style-loader' },
                    { 
                        loader: 'cache-loader',
                        options: {
                            cacheDirectory: path.resolve(__dirname, '.webpack/cache2-postcss')
                        }
                    },
                    { 
                        loader: 'css-loader', 
                        options: {
                            modules: true,
                            importLoaders: 1,
                            localIdentName: '[name]_[local]_[hash:base64:5]',
                            camelCase: true
                        }
                    },
                    { 
                        loader: 'postcss-loader',
                        options: {
                            ident: 'postcss',
                            plugins: () => [postcssImport, postcssVars, autoprefixer]
                        }
                    }
                ]
            }
        ]
    },
    plugins: [
        new HardSourceWebpackPlugin({
            cacheDirectory: path.resolve(__dirname, '.webpack/cache3-hard-source')
        })
    ],
};

if (!process.env.CI) base.plugins.push(new webpack.ProgressPlugin());

module.exports = [
    defaultsDeep({}, base, {
        entry: {
            'editor': './src/playground/editor.jsx',
            'addon-settings': './src/playground/addon-settings.jsx',
            'credits': './src/playground/credits/credits.jsx'
        },
        output: { path: path.resolve(__dirname, 'build') },
        module: {
            rules: base.module.rules.concat([
                {
                    test: /\.(svg|png|wav|gif|jpg|avif|mp3|ttf|otf|woff2|ico)$/,
                    loader: 'file-loader',
                    options: { outputPath: 'static/assets/' }
                }
            ])
        },
        optimization: {
            splitChunks: {
                chunks: 'all',
                minChunks: 2,
                minSize: 50000,
                maxInitialRequests: 5
            }
        },
        plugins: base.plugins.concat([
            new webpack.DefinePlugin({
                'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
                'process.env.DEBUG': Boolean(process.env.DEBUG),
                'process.env.ROOT': JSON.stringify(root)
            }),
            new HtmlWebpackPlugin({
                chunks: ['editor'], template: 'src/playground/index.ejs', filename: 'editor.html',
                title: 'PenguinMod - Editor', ...htmlWebpackPluginCommon
            }),
            new HtmlWebpackPlugin({
                chunks: ['addon-settings'], template: 'src/playground/simple.ejs', filename: 'addons.html',
                title: 'Addon Settings - PenguinMod', ...htmlWebpackPluginCommon
            }),
            new HtmlWebpackPlugin({
                chunks: ['credits'], template: 'src/playground/simple.ejs', filename: 'credits.html',
                title: 'PenguinMod & TurboWarp Credits', noSplash: true, ...htmlWebpackPluginCommon
            }),
            new CopyWebpackPlugin({ patterns: [{ from: 'static', to: '' }] }),
            new CopyWebpackPlugin({ patterns: [{ from: 'node_modules/scratch-blocks/media', to: 'static/blocks-media' }] })
        ])
    })
];
