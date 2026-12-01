#!/bin/sh
# Builds dist/usher.plugin: the plugin as one file, for adding on Claude's Plugins page
# (regular chats, projects and the desktop app's Code tab).
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir -p dist/usher
cp -R plugin/. dist/usher/
(cd dist && zip -qr usher.plugin usher -x '*.DS_Store')
rm -rf dist/usher
echo "Built dist/usher.plugin"
