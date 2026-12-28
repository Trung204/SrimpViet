#!/bin/sh
set -eu
cd "$(dirname "$0")"
${ZIG:-zig} cc -x c++ -target wasm32-freestanding -std=c++17 -ffreestanding -nostdlib -fno-exceptions -fno-rtti -fno-threadsafe-statics -O3 -Wl,--no-entry -rdynamic  Bridge.cpp -o tank.wasm
