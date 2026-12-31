#!/usr/bin/env bash
set -euo pipefail

mkdir -p public/models public/draco
cp -r node_modules/three/examples/jsm/libs/draco/gltf/* public/draco/

join_url() {
  local IFS='/'
  echo "$*"
}

download_glb() {
  local filename="$1"
  shift
  local url
  url=$(join_url "$@")
  echo "Downloading $filename from $url ..."
  curl -fL --retry 3 -o "public/models/$filename" "$url"

  local magic
  magic=$(head -c 4 "public/models/$filename" || true)
  if [ "$magic" != "glTF" ]; then
    echo "ERROR: $filename is not a valid binary .glb (got '$magic')" >&2
    exit 1
  fi
  echo "OK: $filename ($(du -h "public/models/$filename" | cut -f1))"
}

SUB="raw"
DOMAIN="githubusercontent.com"
HOST="${SUB}.${DOMAIN}"

TOKYO_PARTS=("https:/" "$HOST" "mrdoob" "three.js" "dev" "examples" "models" "gltf" "LittlestTokyo.glb")
SOLDIER_PARTS=("https:/" "$HOST" "mrdoob" "three.js" "dev" "examples" "models" "gltf" "Soldier.glb")
ROBOT_PARTS=("https:/" "$HOST" "mrdoob" "three.js" "dev" "examples" "models" "gltf" "RobotExpressive" "RobotExpressive.glb")
HELMET_PARTS=("https:/" "$HOST" "KhronosGroup" "glTF-Sample-Assets" "main" "Models" "DamagedHelmet" "glTF-Binary" "DamagedHelmet.glb")

download_glb "LittlestTokyo.glb" "${TOKYO_PARTS[@]}"
download_glb "Soldier.glb" "${SOLDIER_PARTS[@]}"
download_glb "RobotExpressive.glb" "${ROBOT_PARTS[@]}"
download_glb "DamagedHelmet.glb" "${HELMET_PARTS[@]}"

echo "Done! All models saved to public/models/"
